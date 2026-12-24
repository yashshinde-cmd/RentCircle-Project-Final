import hashlib
import hmac
import os
import re
import secrets
import uuid
from pathlib import Path
from werkzeug.utils import secure_filename
from flask import current_app


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_secure_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip().lower()).strip("-")
    return slug[:120] or "item"


def compute_payment_signature(order_id: str, transaction_id: str, amount_str: str) -> str:
    secret = current_app.config["PAYMENT_GATEWAY_KEY_SECRET"].encode("utf-8")
    message = f"{order_id}|{transaction_id}|{amount_str}".encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def verify_payment_signature(order_id: str, transaction_id: str, amount_str: str, signature: str) -> bool:
    if not signature:
        return False
    expected = compute_payment_signature(order_id, transaction_id, amount_str)
    return hmac.compare_digest(expected, signature)


def _sniff_magic_bytes(header: bytes, ext: str) -> bool:
    if ext in {"jpg", "jpeg"}:
        return header.startswith(b"\xff\xd8\xff")
    if ext == "png":
        return header.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == "webp":
        return len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP"
    if ext == "pdf":
        return header.startswith(b"%PDF-")
    return False


def save_validated_upload(file_storage, subfolder: str, allowed_exts: set[str]) -> tuple[str, str]:
    if not file_storage or not file_storage.filename:
        raise ValueError("No file provided.")

    safe_orig = secure_filename(file_storage.filename)
    if "." not in safe_orig:
        raise ValueError("File must have an extension.")
    ext = safe_orig.rsplit(".", 1)[1].lower()
    if ext not in allowed_exts:
        raise ValueError(f"Unsupported file type '.{ext}'. Allowed: {', '.join(sorted(allowed_exts))}")

    mime = (file_storage.mimetype or "").lower()
    allowed_mimes = {
        "png": {"image/png"},
        "jpg": {"image/jpeg", "image/jpg"},
        "jpeg": {"image/jpeg", "image/jpg"},
        "webp": {"image/webp"},
        "pdf": {"application/pdf"},
    }
    if mime and mime not in allowed_mimes.get(ext, set()) and mime != "application/octet-stream":
        raise ValueError(f"Invalid MIME type '{mime}' for .{ext} file.")

    # Read magic bytes & restore stream position
    stream = file_storage.stream
    pos = stream.tell()
    header = stream.read(16)
    stream.seek(pos)
    if not _sniff_magic_bytes(header, ext):
        raise ValueError("File content does not match its declared type.")

    upload_root = Path(current_app.config["UPLOAD_FOLDER"]).resolve()
    target_dir = (upload_root / subfolder).resolve()
    if not str(target_dir).startswith(str(upload_root)):
        raise ValueError("Invalid upload path.")
    target_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}.{ext}"
    dest = (target_dir / filename).resolve()
    if not str(dest).startswith(str(target_dir)):
        raise ValueError("Invalid destination path.")

    file_storage.save(str(dest))
    return filename, mime or f"image/{ext}"


def apply_security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-XSS-Protection", "1; mode=block")
    response.headers.setdefault(
        "Permissions-Policy",
        "geolocation=(), microphone=(), camera=()",
    )
    if not current_app.config.get("DEBUG"):
        response.headers.setdefault(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains",
        )
    return response
