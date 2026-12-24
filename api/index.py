import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.extensions import db

env_name = os.getenv("FLASK_ENV", "production")
app = create_app(env_name)

with app.app_context():
    db.create_all()
    # Seed demo data on fresh SQLite /tmp cold start or when SEED_ON_START=true
    should_seed = os.getenv("SEED_ON_START", "").lower() in {"1", "true", "yes"} or (
        app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite")
    )
    if should_seed:
        try:
            from seed import seed as run_seed
            run_seed(app)
        except Exception as exc:
            app.logger.warning("Auto-seed skipped: %s", exc)
