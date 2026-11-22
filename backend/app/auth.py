from functools import wraps

from flask import current_app, g, jsonify, request, session

from .db import get_conn


def check_origin():
    """Reject state-changing requests that come from an unknown website (CSRF defence)."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return None
    origin = request.headers.get("Origin")
    if origin and origin not in current_app.config["ALLOWED_ORIGINS"]:
        return jsonify(errors={"_form": "forbidden"}), 403
    return None


def add_no_store(response):
    response.headers["Cache-Control"] = "no-store"
    return response


def get_current_admin():
    admin_id = session.get("admin_id")
    if not admin_id:
        return None
    with get_conn() as conn:
        return conn.execute(
            "select id, email, name from admin_users where id = %s and is_active",
            (admin_id,),
        ).fetchone()


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        admin = get_current_admin()
        if admin is None:
            return jsonify(errors={"_form": "unauthorized"}), 401
        g.admin = admin
        return view(*args, **kwargs)

    return wrapper