import os

from flask import jsonify, send_from_directory
from werkzeug.security import safe_join


def register_frontend(app, dist_dir):
    """Serve the built React app from Flask so the site and the API share one origin."""

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def frontend(path):
        # Unknown API routes should be JSON 404s, not the web page
        if path == "api" or path.startswith("api/"):
            return jsonify(errors={"_form": "not_found"}), 404

        if path:
            candidate = safe_join(dist_dir, path)
            if candidate and os.path.isfile(candidate):
                response = send_from_directory(dist_dir, path)
                if path.startswith("assets/"):
                    # Vite puts a content hash in these file names, so they can be cached forever
                    response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
                return response

            # A missing file (has an extension) is a real 404, not a page for React Router
            if "." in path.rsplit("/", 1)[-1]:
                return "Not found", 404

        # Everything else is a page route handled by React Router
        response = send_from_directory(dist_dir, "index.html")
        response.headers["Cache-Control"] = "no-cache"
        return response