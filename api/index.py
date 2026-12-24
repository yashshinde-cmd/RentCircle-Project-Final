import os
import sys
from pathlib import Path
from flask import send_from_directory

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
DIST_DIR = ROOT_DIR / "frontend" / "dist"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.extensions import db

env_name = os.getenv("FLASK_ENV", "production")
app = create_app(env_name)

with app.app_context():
    db.create_all()
    should_seed = os.getenv("SEED_ON_START", "").lower() in {"1", "true", "yes"} or (
        app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite")
    )
    if should_seed:
        try:
            from seed import seed as run_seed
            run_seed(app)
        except Exception as exc:
            app.logger.warning("Auto-seed skipped: %s", exc)


# Safety fallback: if Vercel's Python/Flask runtime forwards non-API routes to Flask,
# serve the built React SPA directly from frontend/dist instead of returning a JSON 404.
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_spa(path: str):
    if path.startswith("api/") or path.startswith("uploads/"):
        from app.utils.responses import error
        return error("The requested URL was not found on the server.", status=404)
    if DIST_DIR.is_dir():
        target = (DIST_DIR / path).resolve()
        if path and str(target).startswith(str(DIST_DIR.resolve())) and target.is_file():
            return send_from_directory(str(DIST_DIR), path)
        index_file = DIST_DIR / "index.html"
        if index_file.is_file():
            return send_from_directory(str(DIST_DIR), "index.html")
    from app.utils.responses import ok
    return ok({"service": "RentCircle API", "status": "healthy"})
