import getpass
import os
import sys

import psycopg
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

MIN_PASSWORD_LENGTH = 12


def main():
    load_dotenv()
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        sys.exit("DATABASE_URL is not set. Check backend/.env")

    email = input("Admin email: ").strip().lower()
    name = input("Display name: ").strip()
    if "@" not in email or not name:
        sys.exit("A valid email and a name are required.")

    password = getpass.getpass(f"Password (min {MIN_PASSWORD_LENGTH} characters): ")
    if len(password) < MIN_PASSWORD_LENGTH:
        sys.exit(f"Password must be at least {MIN_PASSWORD_LENGTH} characters.")
    if password != getpass.getpass("Repeat password: "):
        sys.exit("Passwords do not match.")

    password_hash = generate_password_hash(password)

    # Running this again for the same email resets the password and unlocks the account
    with psycopg.connect(database_url, autocommit=True, prepare_threshold=None) as conn:
        conn.execute(
            """
            insert into admin_users (email, name, password_hash)
            values (%s, %s, %s)
            on conflict ((lower(email))) do update set
              name = excluded.name,
              password_hash = excluded.password_hash,
              failed_attempts = 0,
              locked_until = null,
              is_active = true
            """,
            (email, name, password_hash),
        )
    print(f"Admin saved: {email}")


if __name__ == "__main__":
    main()