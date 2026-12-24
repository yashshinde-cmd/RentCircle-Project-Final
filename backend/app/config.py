import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
IS_VERCEL = bool(os.getenv("VERCEL"))


def _normalize_db_url(raw: str | None) -> str:
    if raw:
        url = raw.strip()
        if url.startswith("mysql://"):
            url = "mysql+pymysql://" + url[len("mysql://"):]
        return url
    if IS_VERCEL:
        return "sqlite:////tmp/rentcircle_dev.db"
    return f"sqlite:///{BASE_DIR / 'rentcircle_dev.db'}"


def _parse_origins(raw: str) -> list[str]:
    origins = [o.strip() for o in (raw or "").split(",") if o.strip()]
    vercel_url = os.getenv("VERCEL_URL", "").strip()
    if vercel_url:
        full = vercel_url if vercel_url.startswith("http") else f"https://{vercel_url}"
        if full not in origins:
            origins.append(full)
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


class BaseConfig:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-secret-key-in-prod-rentcircle")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-only-change-jwt-key-in-prod-rentcircle")

    # Primary database is MySQL; local SQLite fallback is used when DATABASE_URL is unset
    SQLALCHEMY_DATABASE_URI = _normalize_db_url(os.getenv("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True}
        if SQLALCHEMY_DATABASE_URI.startswith("sqlite")
        else {"pool_pre_ping": True, "pool_recycle": 280}
    )

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(seconds=int(os.getenv("JWT_ACCESS_EXPIRES", "1800")))
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(seconds=int(os.getenv("JWT_REFRESH_EXPIRES", "604800")))
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"
    JWT_ERROR_MESSAGE_KEY = "message"

    CORS_ORIGINS = _parse_origins(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))

    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", str(8 * 1024 * 1024)))
    UPLOAD_FOLDER = (
        "/tmp/rentcircle_uploads"
        if IS_VERCEL
        else str((BASE_DIR / os.getenv("UPLOAD_FOLDER", "uploads")).resolve())
    )
    ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
    ALLOWED_DOC_EXTENSIONS = {"png", "jpg", "jpeg", "pdf"}

    PAYMENT_GATEWAY_PROVIDER = os.getenv("PAYMENT_GATEWAY_PROVIDER", "demo_hmac")
    PAYMENT_GATEWAY_KEY_ID = os.getenv("PAYMENT_GATEWAY_KEY_ID", "rc_test_key_id")
    PAYMENT_GATEWAY_KEY_SECRET = os.getenv(
        "PAYMENT_GATEWAY_KEY_SECRET",
        "rc_dev_hmac_secret_change_in_production",
    )

    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_DEFAULT = "200 per minute"
    RATELIMIT_HEADERS_ENABLED = True

    MAX_FAILED_LOGIN_ATTEMPTS = int(os.getenv("MAX_FAILED_LOGIN_ATTEMPTS", "5"))
    ACCOUNT_LOCKOUT_MINUTES = int(os.getenv("ACCOUNT_LOCKOUT_MINUTES", "15"))
    SECURITY_PLATFORM_FEE_RATE = 0.05  # 5% service fee


class DevelopmentConfig(BaseConfig):
    DEBUG = True


class TestingConfig(BaseConfig):
    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = os.getenv("TEST_DATABASE_URL", "sqlite:///:memory:")
    SQLALCHEMY_ENGINE_OPTIONS = {}
    RATELIMIT_ENABLED = False
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=30)
    PAYMENT_GATEWAY_KEY_SECRET = "test_payment_hmac_secret_12345"


class ProductionConfig(BaseConfig):
    DEBUG = False
    TESTING = False
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}
