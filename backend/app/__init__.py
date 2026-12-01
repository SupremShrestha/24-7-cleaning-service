import os
from datetime import timedelta

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from .db import init_db
from .routes.admin_auth import bp as admin_auth_bp
from .routes.admin_bookings import bp as admin_bookings_bp
from .routes.bookings import bp as bookings_bp
from .routes.health import bp as health_bp
from .routes.municipalities import bp as municipalities_bp
from .routes.services import bp as services_bp
from .spa import register_frontend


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

    secret_key = os.environ.get("SECRET_KEY", "")
    if len(secret_key) < 32:
        raise RuntimeError(
            "SECRET_KEY is missing or too short. Generate one with: "
            'python -c "import secrets; print(secrets.token_hex(32))"'
        )

    origins = [
        o.strip()
        for o in os.environ.get("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
        if o.strip()
    ]

    app.config.update(
        SECRET_KEY=secret_key,
        ALLOWED_ORIGINS=origins,
        SESSION_COOKIE_NAME="cs_admin",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE=os.environ.get("SESSION_COOKIE_SAMESITE", "Lax"),
        SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "0") == "1",
        PERMANENT_SESSION_LIFETIME=timedelta(hours=12),
    )

    CORS(
        app,
        resources={r"/api/*": {"origins": origins}},
        supports_credentials=True,
    )

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(services_bp, url_prefix="/api")
    app.register_blueprint(municipalities_bp, url_prefix="/api")
    app.register_blueprint(bookings_bp, url_prefix="/api")
    app.register_blueprint(admin_auth_bp, url_prefix="/api/admin")
    app.register_blueprint(admin_bookings_bp, url_prefix="/api/admin")

    # In production the built React app is served from here too (one origin).
    # In development FRONTEND_DIST is unset and Vite serves the frontend instead.
    dist_dir = os.environ.get("FRONTEND_DIST")
    if dist_dir and os.path.isdir(dist_dir):
        register_frontend(app, os.path.abspath(dist_dir))

    return app