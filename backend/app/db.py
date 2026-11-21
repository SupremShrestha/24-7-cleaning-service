import atexit

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

pool = None


def init_db(database_url):
    global pool
    pool = ConnectionPool(
        conninfo=database_url,
        min_size=1,
        max_size=5,
        timeout=10,
        open=False,
        check=ConnectionPool.check_connection,
        # prepare_threshold=None keeps this compatible with Supabase's pooler
        kwargs={"row_factory": dict_row, "prepare_threshold": None},
    )
    pool.open()
    atexit.register(pool.close)


def get_conn():
    """Use as: with get_conn() as conn: conn.execute(...)"""
    return pool.connection()