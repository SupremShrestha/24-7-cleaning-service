from datetime import datetime, timezone

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from ..auth import add_no_store, check_origin, get_current_admin
from ..db import get_conn

bp = Blueprint("admin_auth", __name__)
bp.before_request(check_origin)
bp.after_request(add_no_store)

MAX_FAILED_ATTEMPTS = 5
LOCK_MINUTES = 15
MAX_PASSWORD_LENGTH = 200
# Checked against when the email is unknown, so unknown and known emails take equally long
DUMMY_HASH = generate_password_hash("dummy-password-for-timing")


def admin_json(admin):
    return {"id": admin["id"], "name": admin["name"], "email": admin["email"]}


@bp.post("/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(errors={"_form": "invalid_request"}), 400

    email = str(data.get("email") or "").strip().lower()
    password = data.get("password")
    if not email or not isinstance(password, str) or not password:
        return jsonify(errors={"_form": "required"}), 400
    if len(password) > MAX_PASSWORD_LENGTH:
        return jsonify(errors={"_form": "invalid_credentials"}), 401

    with get_conn() as conn:
        admin = conn.execute(
            """
            select id, email, name, password_hash, is_active, failed_attempts, locked_until
            from admin_users
            where lower(email) = %s
            """,
            (email,),
        ).fetchone()

        if (
            admin
            and admin["locked_until"]
            and admin["locked_until"] > datetime.now(timezone.utc)
        ):
            return jsonify(errors={"_form": "too_many_attempts"}), 429

        password_ok = check_password_hash(
            admin["password_hash"] if admin else DUMMY_HASH, password
        )

        if not admin or not admin["is_active"] or not password_ok:
            if admin:
                attempts = admin["failed_attempts"] + 1
                if attempts >= MAX_FAILED_ATTEMPTS:
                    conn.execute(
                        """
                        update admin_users
                        set failed_attempts = 0,
                            locked_until = now() + make_interval(mins => %s)
                        where id = %s
                        """,
                        (LOCK_MINUTES, admin["id"]),
                    )
                else:
                    conn.execute(
                        "update admin_users set failed_attempts = %s where id = %s",
                        (attempts, admin["id"]),
                    )
            return jsonify(errors={"_form": "invalid_credentials"}), 401

        conn.execute(
            """
            update admin_users
            set failed_attempts = 0, locked_until = null, last_login_at = now()
            where id = %s
            """,
            (admin["id"],),
        )

    session.clear()
    session["admin_id"] = admin["id"]
    session.permanent = True
    return jsonify(admin=admin_json(admin))


@bp.post("/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@bp.get("/me")
def me():
    admin = get_current_admin()
    if admin is None:
        return jsonify(errors={"_form": "unauthorized"}), 401
    return jsonify(admin=admin_json(admin))