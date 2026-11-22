from datetime import datetime
from decimal import Decimal, InvalidOperation
from zoneinfo import ZoneInfo

from flask import Blueprint, g, jsonify, request
from psycopg.types.json import Jsonb

from ..auth import add_no_store, check_origin, login_required
from ..db import get_conn

bp = Blueprint("admin_bookings", __name__)
bp.before_request(check_origin)
bp.after_request(add_no_store)

NEPAL_TZ = ZoneInfo("Asia/Kathmandu")
PAGE_SIZE = 20

STATUSES = ["pending", "confirmed", "in_progress", "completed", "cancelled", "rejected"]
TRANSITIONS = {
    "pending": ["confirmed", "rejected", "cancelled"],
    "confirmed": ["in_progress", "completed", "cancelled"],
    "in_progress": ["completed", "cancelled"],
    "completed": [],
    "cancelled": [],
    "rejected": [],
}
NEEDS_SCHEDULE = {"confirmed", "in_progress", "completed"}

BASE_SELECT = """
    select b.*, s.name_en as service_name, m.name_en as municipality_name
    from bookings b
    join services s on s.id = b.service_id
    join municipalities m on m.slug = b.municipality
"""


def to_local(dt):
    """Datetime in Nepal time as 'YYYY-MM-DDTHH:MM', the format <input type=datetime-local> uses."""
    return dt.astimezone(NEPAL_TZ).strftime("%Y-%m-%dT%H:%M") if dt else None


def serialize(row):
    amount = row["final_amount_npr"]
    return {
        "id": str(row["id"]),
        "reference": row["reference"],
        "status": row["status"],
        "allowed_next": TRANSITIONS[row["status"]],
        "service_name": row["service_name"],
        "customer_name": row["customer_name"],
        "customer_phone": row["customer_phone"],
        "customer_email": row["customer_email"],
        "municipality_name": row["municipality_name"],
        "address_line": row["address_line"],
        "landmark": row["landmark"],
        "requested_date": row["requested_date"].isoformat(),
        "requested_time_slot": row["requested_time_slot"],
        "notes": row["notes"],
        "scheduled_start": to_local(row["scheduled_start"]),
        "scheduled_end": to_local(row["scheduled_end"]),
        "final_amount_npr": str(amount) if amount is not None else None,
        "admin_notes": row["admin_notes"],
        "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat(),
    }


def serialize_event(event):
    return {
        "id": event["id"],
        "event_type": event["event_type"],
        "from_status": event["from_status"],
        "to_status": event["to_status"],
        "changes": event["changes"],
        "admin_name": event["admin_name"],
        "created_at": event["created_at"].isoformat(),
    }


def load_payload(conn, booking_id):
    row = conn.execute(f"{BASE_SELECT} where b.id = %s", (booking_id,)).fetchone()
    if row is None:
        return None
    events = conn.execute(
        """
        select e.id, e.event_type, e.from_status, e.to_status, e.changes,
               e.created_at, a.name as admin_name
        from booking_events e
        left join admin_users a on a.id = e.admin_id
        where e.booking_id = %s
        order by e.created_at desc, e.id desc
        """,
        (booking_id,),
    ).fetchall()
    return {"booking": serialize(row), "events": [serialize_event(e) for e in events]}


def parse_local_datetime(value):
    """Returns (datetime or None, error code or None). Empty means 'clear it'."""
    if value is None or value == "":
        return None, None
    if not isinstance(value, str):
        return None, "invalid_datetime"
    try:
        parsed = datetime.strptime(value, "%Y-%m-%dT%H:%M")
    except ValueError:
        return None, "invalid_datetime"
    return parsed.replace(tzinfo=NEPAL_TZ), None


def parse_amount(value):
    if value is None or value == "":
        return None, None
    try:
        amount = Decimal(str(value).strip())
    except InvalidOperation:
        return None, "invalid_amount"
    if not amount.is_finite() or amount < 0 or amount > Decimal("10000000"):
        return None, "invalid_amount"
    return amount.quantize(Decimal("0.01")), None


def parse_updates(data, current):
    """Returns (db updates, change log, errors). Only whitelisted columns can appear."""
    updates, changes, errors = {}, {}, {}

    def display(value):
        if isinstance(value, datetime):
            return to_local(value)
        if isinstance(value, Decimal):
            return str(value)
        return value

    def apply(field, new_value):
        if new_value != current[field]:
            updates[field] = new_value
            changes[field] = {"from": display(current[field]), "to": display(new_value)}

    def final(field):
        return updates[field] if field in updates else current[field]

    if "status" in data:
        new_status = data["status"]
        if not isinstance(new_status, str) or new_status not in STATUSES:
            errors["status"] = "invalid_choice"
        elif new_status != current["status"]:
            if new_status not in TRANSITIONS[current["status"]]:
                errors["status"] = "invalid_transition"
            else:
                apply("status", new_status)

    for field in ("scheduled_start", "scheduled_end"):
        if field in data:
            value, error = parse_local_datetime(data[field])
            if error:
                errors[field] = error
            else:
                apply(field, value)

    if "final_amount_npr" in data:
        value, error = parse_amount(data["final_amount_npr"])
        if error:
            errors["final_amount_npr"] = error
        else:
            apply("final_amount_npr", value)

    if "admin_notes" in data:
        raw = data["admin_notes"]
        if raw is not None and not isinstance(raw, str):
            errors["admin_notes"] = "invalid_request"
        else:
            notes = (raw or "").strip() or None
            if notes and len(notes) > 1000:
                errors["admin_notes"] = "too_long"
            else:
                apply("admin_notes", notes)

    if not errors:
        start, end = final("scheduled_start"), final("scheduled_end")
        if start and end and end <= start:
            errors["scheduled_end"] = "end_before_start"
        if final("status") in NEEDS_SCHEDULE:
            if start is None:
                errors["scheduled_start"] = "schedule_required"
            if end is None:
                errors["scheduled_end"] = "schedule_required"
        if final("status") == "completed" and final("final_amount_npr") is None:
            errors["final_amount_npr"] = "amount_required"

    return updates, changes, errors


@bp.get("/bookings")
@login_required
def list_bookings():
    status = request.args.get("status", "pending")
    if status != "all" and status not in STATUSES:
        return jsonify(errors={"status": "invalid_choice"}), 400

    query_text = (request.args.get("q") or "").strip()[:100]
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1

    where, params = [], []
    if status != "all":
        where.append("b.status = %s")
        params.append(status)
    if query_text:
        escaped = (
            query_text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        )
        like = f"%{escaped}%"
        where.append(
            "(b.reference ilike %s or b.customer_name ilike %s or b.customer_phone ilike %s)"
        )
        params.extend([like, like, like])
    where_sql = ("where " + " and ".join(where)) if where else ""

    with get_conn() as conn:
        total = conn.execute(
            f"select count(*) as n from bookings b {where_sql}", params
        ).fetchone()["n"]
        rows = conn.execute(
            f"{BASE_SELECT} {where_sql} order by b.created_at desc limit %s offset %s",
            [*params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
        ).fetchall()
        count_rows = conn.execute(
            "select status, count(*) as n from bookings group by status"
        ).fetchall()

    counts = {s: 0 for s in STATUSES}
    for row in count_rows:
        counts[row["status"]] = row["n"]
    counts["all"] = sum(counts[s] for s in STATUSES)

    return jsonify(
        items=[serialize(r) for r in rows],
        total=total,
        page=page,
        page_size=PAGE_SIZE,
        counts=counts,
    )


@bp.get("/bookings/<uuid:booking_id>")
@login_required
def get_booking(booking_id):
    with get_conn() as conn:
        payload = load_payload(conn, booking_id)
    if payload is None:
        return jsonify(errors={"_form": "not_found"}), 404
    return jsonify(payload)


@bp.patch("/bookings/<uuid:booking_id>")
@login_required
def update_booking(booking_id):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(errors={"_form": "invalid_request"}), 400

    with get_conn() as conn:
        # Lock the row so two admins can't change it at the same moment
        current = conn.execute(
            "select * from bookings where id = %s for update", (booking_id,)
        ).fetchone()
        if current is None:
            return jsonify(errors={"_form": "not_found"}), 404

        updates, changes, errors = parse_updates(data, current)
        if errors:
            return jsonify(errors=errors), 400
        if not updates:
            return jsonify(errors={"_form": "no_changes"}), 400

        columns = ", ".join(f"{column} = %s" for column in updates)
        conn.execute(
            f"update bookings set {columns} where id = %s",
            [*updates.values(), booking_id],
        )

        status_changed = "status" in updates
        conn.execute(
            """
            insert into booking_events
              (booking_id, admin_id, event_type, from_status, to_status, changes)
            values (%s, %s, %s, %s, %s, %s)
            """,
            (
                booking_id,
                g.admin["id"],
                "status_changed" if status_changed else "updated",
                current["status"] if status_changed else None,
                updates.get("status"),
                Jsonb(changes),
            ),
        )
        payload = load_payload(conn, booking_id)

    return jsonify(payload)