from flask import Blueprint, current_app, jsonify

from ..db import get_conn

bp = Blueprint("health", __name__)


@bp.get("/health")
def health():
    return jsonify(status="ok")


@bp.get("/health/db")
def health_db():
    try:
        with get_conn() as conn:
            conn.execute("select 1")
        return jsonify(database="ok")
    except Exception:
        current_app.logger.exception("Database health check failed")
        return jsonify(database="unavailable"), 503