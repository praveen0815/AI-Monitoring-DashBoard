import hashlib
import hmac
from datetime import datetime, timezone

from app.core.config import settings
from app.core.errors import APIError


def hash_token(token: str) -> str:
    material = f"{settings.token_pepper}:{token}".encode()
    return hashlib.sha256(material).hexdigest()


def normalize_phone(phone: str) -> str:
    digits = "".join(character for character in phone if character.isdigit())
    if len(digits) == 10:
        return f"+91{digits}"
    if digits.startswith("91") and len(digits) == 12:
        return f"+{digits}"
    if not digits:
        return ""
    return f"+{digits}"


def mask_phone(phone: str) -> str:
    digits = "".join(character for character in phone if character.isdigit())
    if len(digits) <= 4:
        return "****"
    return f"{'*' * (len(digits) - 4)}{digits[-4:]}"


def verify_webhook_signature(raw_body: bytes, header_value: str | None) -> None:
    if not header_value:
        raise APIError(401, "WEBHOOK_SIGNATURE_MISSING", "A webhook signature is required")
    supplied = header_value.removeprefix("sha256=").strip()
    expected = hmac.new(settings.webhook_secret.encode(), raw_body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(supplied, expected):
        raise APIError(401, "WEBHOOK_SIGNATURE_INVALID", "Webhook signature verification failed")


def service_token_matches(token: str) -> bool:
    return hmac.compare_digest(token.encode(), settings.service_token.encode())


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def assert_fresh_timestamp(value: datetime) -> None:
    delta = abs((datetime.now(timezone.utc) - as_utc(value)).total_seconds())
    if delta > settings.webhook_tolerance_seconds:
        raise APIError(401, "WEBHOOK_TIMESTAMP_EXPIRED", "Integration timestamp is outside the allowed window")
