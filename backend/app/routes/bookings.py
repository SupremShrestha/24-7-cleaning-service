import logging
import re
import secrets
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from flask import Blueprint, jsonify, request
from psycopg.errors import UniqueViolation

from ..db import get_conn
from ..notify import send_telegram
from ..turnstile import verify_turnstile

bp = Blueprint("bookings", __name__)
log = logging.getLogger(__name__)

NEPAL_TZ = ZoneInfo("Asia/Kathmandu")
TIME_SLOTS = {"morning", "afternoon", "evening"}
# No 0/O/1/I/L, so references are easy to read out over a phone call
REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
MAX_DAYS_AHEAD = 90
MAX_REQUESTS_PER_PHONE_PER_DAY = 3
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def make_reference():
    return "CLN-" + "".join(secrets.choice(REF_ALPHABET) for _ in range(6))


def clean(value, multiline=False):
    if not isinstance(value, str):
        return ""
    if multiline:
        return value.strip()
    return " ".join(value.split())


def normalize_phone(raw):
    """Accepts 98XXXXXXXX, +977-98XXXXXXXX, or a Kathmandu valley landline 01XXXXXXX."""
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("977") and len(digits) > 10:
        digits = digits[3:]
    if re.fullmatch(r"9[678]\d{8}", digits) or re.fullmatch(r"01\d{7}", digits):
        return digits
    return None


def validate(data):
    errors = {}
    out = {}

    def text(field, min_len, max_len, required=True, multiline=False):
        value = clean(data.get(field), multiline)
        if not value:
            if required:
                errors[field] = "required"
            out[field] = None
        elif len(value) < min_len:
            errors[field] = "too_short"
        elif len(value) > max_len:
            errors[field] = "too_long"
        else:
            out[field] = value

    text("customer_name", 2, 100)
    text("address_line", 3, 200)
    text("landmark", 0, 120, required=False)
    text("notes", 0, 500, required=False, multiline=True)
    text("customer_email", 0, 120, required=False)
    text("service_slug", 1, 100)
    text("municipality", 1, 100)

    if out.get("customer_email") and not EMAIL_RE.match(out["customer_email"]):
        errors["customer_email"] = "invalid_email"

    raw_phone = clean(data.get("customer_phone"))
    if not raw_phone:
        errors["customer_phone"] = "required"
    else:
        phone = normalize_phone(raw_phone)
        if phone is None:
            errors["customer_phone"] = "invalid_phone"
        else:
            out["customer_phone"] = phone

    slot = clean(data.get("requested_time_slot"))
    if not slot:
        errors["requested_time_slot"] = "required"
    elif slot not in TIME_SLOTS:
        errors["requested_time_slot"] = "invalid_choice"
    else:
        out["requested_time_slot"] = slot

    raw_date = clean(data.get("requested_date"))
    if not raw_date:
        errors["requested_date"] = "required"
    else:
        try:
            requested = date.fromisoformat(raw_date)
        except ValueError:
            errors["requested_date"] = "invalid_date"
        else:
            today = datetime.now(NEPAL_TZ).date()
            if requested < today:
                errors["requested_date"] = "date_in_past"
            elif requested > today + timedelta(days=MAX_DAYS_AHEAD):
                errors["requested_date"] = "date_too_far"
            else:
                out["requested_date"] = requested

    return out, errors


@bp.post("/bookings")
def create_booking():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(errors={"_form": "invalid_request"}), 400

    # Honeypot: real users never see or fill this field. Pretend success, save nothing.
    if clean(data.get("website")):
        return jsonify(reference=make_reference()), 201

    cd, errors = validate(data)
    if errors:
        return jsonify(errors=errors), 400

    token = data.get("turnstile_token")
    if not isinstance(token, str) or not token:
        return jsonify(errors={"_form": "captcha_required"}), 400
    verified = verify_turnstile(token)
    if verified is None:
        return jsonify(errors={"_form": "server"}), 503
    if not verified:
        return jsonify(errors={"_form": "captcha_failed"}), 400

    with get_conn() as conn:
        service = conn.execute(
            "select id, name_en from services where slug = %s and is_active",
            (cd["service_slug"],),
        ).fetchone()
        area = conn.execute(
            "select name_en from municipalities where slug = %s and is_active",
            (cd["municipality"],),
        ).fetchone()
        recent = conn.execute(
            """
            select count(*) as n from bookings
            where customer_phone = %s and created_at > now() - interval '24 hours'
            """,
            (cd["customer_phone"],),
        ).fetchone()["n"]

    field_errors = {}
    if service is None:
        field_errors["service_slug"] = "invalid_choice"
    if area is None:
        field_errors["municipality"] = "invalid_choice"
    if field_errors:
        return jsonify(errors=field_errors), 400
    if recent >= MAX_REQUESTS_PER_PHONE_PER_DAY:
        return jsonify(errors={"_form": "too_many_requests"}), 429

    reference = None
    for _ in range(5):
        candidate = make_reference()
        try:
            with get_conn() as conn:
                conn.execute(
                    """
                    insert into bookings (
                        reference, service_id, customer_name, customer_phone,
                        customer_email, municipality, address_line, landmark,
                        requested_date, requested_time_slot, notes
                    ) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        candidate,
                        service["id"],
                        cd["customer_name"],
                        cd["customer_phone"],
                        cd["customer_email"],
                        cd["municipality"],
                        cd["address_line"],
                        cd["landmark"],
                        cd["requested_date"],
                        cd["requested_time_slot"],
                        cd["notes"],
                    ),
                )
            reference = candidate
            break
        except UniqueViolation:
            continue  # reference collision (very unlikely): try a new one

    if reference is None:
        log.error("Could not generate a unique booking reference")
        return jsonify(errors={"_form": "server"}), 500

    lines = [
        f"New booking request {reference}",
        f"Service: {service['name_en']}",
        f"Name: {cd['customer_name']}",
        f"Phone: {cd['customer_phone']}",
        f"Area: {area['name_en']}",
        f"Address: {cd['address_line']}",
    ]
    if cd["landmark"]:
        lines.append(f"Landmark: {cd['landmark']}")
    lines.append(f"When: {cd['requested_date']} ({cd['requested_time_slot']})")
    if cd["notes"]:
        lines.append(f"Notes: {cd['notes']}")
    send_telegram("\n".join(lines))

    return jsonify(reference=reference), 201