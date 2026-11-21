from flask import Blueprint, jsonify

from ..db import get_conn

bp = Blueprint("municipalities", __name__)


@bp.get("/municipalities")
def list_municipalities():
    with get_conn() as conn:
        rows = conn.execute(
            """
            select slug, name_en, name_ne
            from municipalities
            where is_active
            order by sort_order, name_en
            """
        ).fetchall()
    return jsonify(rows)