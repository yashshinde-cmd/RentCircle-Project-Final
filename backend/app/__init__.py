import os
from pathlib import Path
from flask import Flask, send_from_directory
from werkzeug.exceptions import HTTPException
from app.config import CONFIG_MAP
from app.extensions import db, migrate, jwt, bcrypt, cors, limiter
from app.models import RefreshToken
from app.routes import ALL_BLUEPRINTS
from app.utils.responses import error, ok
from app.utils.security import apply_security_headers


def create_app(config_name: str | None = None) -> Flask:
    env = config_name or os.getenv("FLASK_ENV", "development")
    app = Flask(__name__)
    app.config.from_object(CONFIG_MAP.get(env, CONFIG_MAP["development"]))

    # Ensure upload directories exist (uses /tmp on Vercel serverless)
    upload_root = Path(app.config["UPLOAD_FOLDER"])
    try:
        (upload_root / "products").mkdir(parents=True, exist_ok=True)
        (upload_root / "verifications").mkdir(parents=True, exist_ok=True)
    except OSError:
        app.logger.warning("Could not create upload directories at %s", upload_root)

    # Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    bcrypt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )
    limiter.init_app(app)

    # JWT callbacks
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        if jwt_payload.get("type") == "refresh":
            jti = jwt_payload.get("jti")
            stored = RefreshToken.query.filter_by(jti=jti).first()
            return stored is None or stored.revoked
        return False

    @jwt.unauthorized_loader
    def unauthorized_cb(reason):
        return error("Authentication token is missing.", status=401)

    @jwt.invalid_token_loader
    def invalid_token_cb(reason):
        return error("Invalid authentication token.", status=401)

    @jwt.expired_token_loader
    def expired_token_cb(jwt_header, jwt_payload):
        return error("Authentication token has expired. Please refresh or sign in again.", status=401)

    @jwt.revoked_token_loader
    def revoked_token_cb(jwt_header, jwt_payload):
        return error("Token has been revoked.", status=401)

    # Register API blueprints
    for bp in ALL_BLUEPRINTS:
        app.register_blueprint(bp)

    # Public product images ONLY (verifications are strictly admin-only via /api/admin/verifications/<id>/document)
    @app.get("/uploads/products/<path:filename>")
    def serve_product_upload(filename: str):
        products_dir = (Path(app.config["UPLOAD_FOLDER"]) / "products").resolve()
        return send_from_directory(str(products_dir), filename)

    @app.get("/api/health")
    def health():
        return ok({"status": "healthy", "service": "RentCircle API", "version": "1.0.0"})

    # Security headers
    @app.after_request
    def _headers(response):
        return apply_security_headers(response)

    # Global error handlers (never leak tracebacks or internal details)
    @app.errorhandler(413)
    def too_large(exc):
        return error("Uploaded file exceeds the maximum allowed size (8 MB).", status=413)

    @app.errorhandler(429)
    def rate_limited(exc):
        return error("Too many requests. Please slow down and try again.", status=429)

    @app.errorhandler(HTTPException)
    def http_err(exc):
        return error(exc.description or "Request error.", status=exc.code or 400)

    @app.errorhandler(Exception)
    def unhandled_err(exc):
        db.session.rollback()
        app.logger.exception("Unhandled error")
        return error("An internal server error occurred.", status=500)

    return app
