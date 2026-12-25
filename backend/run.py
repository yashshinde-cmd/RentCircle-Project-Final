import os
from app import create_app
from app.extensions import db

env_name = os.getenv("FLASK_ENV", "production" if os.getenv("VERCEL") else "development")
app = create_app(env_name)

# Ensure tables (and demo data on SQLite / when SEED_ON_START=true) exist on cold start
# for both local dev and Vercel serverless imports.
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

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
