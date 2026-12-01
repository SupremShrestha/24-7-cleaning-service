import getpass
import os
import sys
from urllib.parse import urlsplit

import create_admin
import migrate


def clean(raw):
    value = raw.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1].strip()
    return value


def describe(url):
    """Prints the non-secret parts of the URL. Returns a list of problems."""
    if "[" in url or "]" in url:
        return ["Remove the [ ] brackets: put your real password in their place."]
    if not url.startswith(("postgresql://", "postgres://")):
        return [
            "It must start with postgresql://. You may have pasted a different value, "
            "such as the https:// project URL or a psql command."
        ]

    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError:
        return [
            "The string can't be parsed. A special character in the password is the "
            "usual cause: reset the password to letters and digits only."
        ]

    user = parts.username or ""
    host = parts.hostname or ""
    password = parts.password or ""

    print(f"scheme  : {parts.scheme}")
    print(f"user    : {user}")
    print(f"host    : {host}")
    print(f"port    : {port}")
    print(f"database: {parts.path.lstrip('/')}")
    print(f"password length: {len(password)}")
    print()

    problems = []
    if not password:
        problems.append("No password was found between the ':' and the '@'.")
    if host.startswith("db."):
        problems.append(
            "This is the Direct connection. In Supabase > Connect, choose the Session pooler."
        )
    elif not host.endswith("pooler.supabase.com"):
        problems.append("The host should end in pooler.supabase.com (Session pooler).")
    elif "." not in user:
        problems.append("With the pooler, the user must look like postgres.<project-ref>.")
    if parts.query:
        problems.append("Remove everything from the '?' onward.")
    if port == 6543:
        print("Note: port 6543 is the Transaction pooler. It should work, but the Session")
        print("pooler (port 5432) is what we've used so far.\n")
    return problems


def main():
    raw = getpass.getpass("Production DATABASE_URL (input is hidden): ")
    url = clean(raw)
    print(f"\nReceived {len(url)} characters.\n")

    if not url:
        sys.exit("Nothing was pasted. Copy the string, paste it at the prompt, press Enter.")

    problems = describe(url)
    if problems:
        print("Problems found:")
        for problem in problems:
            print(" -", problem)
        sys.exit(1)

    # An environment variable wins over backend/.env, so your dev database is untouched
    os.environ["DATABASE_URL"] = url
    migrate.main()
    create_admin.main()


if __name__ == "__main__":
    main()