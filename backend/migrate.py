import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv

MIGRATIONS_DIR = Path(__file__).parent / "migrations"


def main():
    load_dotenv()
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        sys.exit("DATABASE_URL is not set. Copy .env.example to .env and fill it in.")

    files = sorted(MIGRATIONS_DIR.glob("*.sql"))

    with psycopg.connect(database_url, autocommit=True, prepare_threshold=None) as conn:
        conn.execute(
            """
            create table if not exists schema_migrations (
                filename text primary key,
                applied_at timestamptz not null default now()
            )
            """
        )
        applied = {
            row[0] for row in conn.execute("select filename from schema_migrations")
        }
        pending = [f for f in files if f.name not in applied]

        if not pending:
            print("Nothing to apply.")
            return

        for f in pending:
            print(f"Applying {f.name} ...")
            sql = f.read_text(encoding="utf-8")
            with conn.transaction():
                conn.execute(sql)
                conn.execute(
                    "insert into schema_migrations (filename) values (%s)", (f.name,)
                )
            print(f"Applied {f.name}")


if __name__ == "__main__":
    main()