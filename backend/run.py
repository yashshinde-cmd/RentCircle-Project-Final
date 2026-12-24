from app import create_app
from app.extensions import db

app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite"):
            try:
                from seed import seed as run_seed
                run_seed(app)
            except Exception as exc:
                app.logger.warning("Auto-seed skipped: %s", exc)
    app.run(host="127.0.0.1", port=5000, debug=True)
