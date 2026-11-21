from flask import Blueprint, jsonify

from ..db import get_conn

bp = Blueprint("services", __name__)


@bp.get("/services")
def list_services():
    with get_conn() as conn:
        rows = conn.execute(
            """
            select id, slug, name_en, name_ne,
                   description_en, description_ne, starting_price_npr
            from services
            where is_active
            order by sort_order, id
            """
        ).fetchall()
    return jsonify(rows)