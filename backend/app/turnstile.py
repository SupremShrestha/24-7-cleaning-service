import logging
import os

import requests

log = logging.getLogger(__name__)

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def verify_turnstile(token):
    """Returns True or False, or None if the check could not be completed."""
    secret = os.environ.get("TURNSTILE_SECRET_KEY")
    if not secret:
        log.error("TURNSTILE_SECRET_KEY is not set")
        return None

    try:
        response = requests.post(
            VERIFY_URL,
            data={"secret": secret, "response": token},
            timeout=5,
        )
        return bool(response.json().get("success"))
    except (requests.RequestException, ValueError):
        log.exception("Turnstile verification request failed")
        return None