import logging
import os
import threading

import requests

log = logging.getLogger(__name__)


def _send(token, chat_id, text):
    try:
        response = requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": text, "disable_web_page_preview": True},
            timeout=10,
        )
        if not response.ok:
            log.error("Telegram returned %s: %s", response.status_code, response.text[:200])
    except requests.RequestException as exc:
        # Log only the error type: the exception text can contain the bot token in the URL
        log.error("Telegram request failed: %s", type(exc).__name__)


def send_telegram(text):
    """Fire-and-forget so a slow Telegram never delays the customer's response."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID")
    if not token or not chat_id:
        log.info("Telegram is not configured; skipping notification")
        return
    threading.Thread(target=_send, args=(token, chat_id, text), daemon=True).start()