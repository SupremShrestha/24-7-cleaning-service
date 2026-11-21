import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from .db import init_db
from .routes.bookings import bp as bookings_bp
from .routes.health import bp as health_bp
from .routes.municipalities import bp as municipalities_bp
from .routes.services import bp as services_bp


def create_app():
    load_dotenv()

    app = Flask(__name__)
    # Keep Nepali text readable in JSON responses
    app.json.ensure_ascii = False
    # Reject oversized request bodies outright
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Copy .env.example to .env and fill it in."
        )
    init_db(database_url)

    origins = [
        o.strip()
        for o in os.environ.get("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
        if o.strip()
    ]
    CORS(app, resources={r"/api/*": {"origins": origins}})

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(services_bp, url_prefix="/api")
    app.register_blueprint(municipalities_bp, url_prefix="/api")
    app.register_blueprint(bookings_bp, url_prefix="/api")

    return app