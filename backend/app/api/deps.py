import hashlib
import json
import re
from collections.abc import Generator
from typing import Annotated

from fastapi import Depends, Header, Request
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.errors import APIError
from app.core.security import hash_token, service_token_matches, verify_webhook_signature
from app.models import Employee, IdempotencyRecord, Principal
from app.services.ids import new_id
from app.services.telephony import MockTelephonyProvider

_IDEMPOTENCY = re.compile(r"[A-Za-z0-9_.:-]{8,120}")
_bearer = HTTPBearer(auto_error=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_telephony(request: Request) -> MockTelephonyProvider:
    return request.app.state.telephony


def get_principal(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> Principal:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise APIError(401, "UNAUTHORIZED", "Bearer token required")
    token_hash = hash_token(credentials.credentials.strip())
    principal = db.scalar(select(Principal).where(Principal.token_hash == token_hash, Principal.active.is_(True)))
    if principal is None:
        raise APIError(401, "UNAUTHORIZED", "Bearer token was not recognized")
    return principal


def require_chairman(principal: Principal = Depends(get_principal)) -> Principal:
    if principal.principal_type != "CHAIRMAN":
        raise APIError(403, "MANAGEMENT_ACCESS_DENIED", "Chairman authentication is required")
    return principal


def require_employee(
    db: Session = Depends(get_db),
    principal: Principal = Depends(get_principal),
) -> tuple[Principal, Employee]:
    if principal.principal_type != "EMPLOYEE" or not principal.employee_id:
        raise APIError(403, "EMPLOYEE_ACCESS_DENIED", "Employee authentication is required")
    employee = db.get(Employee, principal.employee_id)
    if employee is None:
        raise APIError(403, "EMPLOYEE_ACCESS_DENIED", "Employee profile is not available")
    return principal, employee


def require_idempotency_key(
    idempotency_key: Annotated[str | None, Header(alias="Idempotency-Key")] = None,
) -> str:
    if not idempotency_key or not _IDEMPOTENCY.fullmatch(idempotency_key):
        raise APIError(
            400,
            "IDEMPOTENCY_KEY_REQUIRED",
            "Provide an Idempotency-Key header of 8 to 120 letters, numbers, or . _ : -",
        )
    return idempotency_key


def request_hash(payload: dict) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str).encode()
    return hashlib.sha256(encoded).hexdigest()


def replay_or_none(db: Session, actor_id: str, key: str, digest: str) -> JSONResponse | None:
    existing = db.scalar(
        select(IdempotencyRecord).where(
            IdempotencyRecord.actor_id == actor_id,
            IdempotencyRecord.idempotency_key == key,
        )
    )
    if existing is None:
        return None
    if existing.request_hash != digest:
        raise APIError(409, "IDEMPOTENCY_CONFLICT", "This Idempotency-Key was already used with a different request")
    return JSONResponse(
        status_code=existing.status_code,
        content=existing.response_body,
        headers={"Idempotency-Replayed": "true"},
    )


def store_idempotency(db: Session, actor_id: str, key: str, digest: str, status_code: int, body: dict) -> None:
    db.add(
        IdempotencyRecord(
            id=new_id("IDM"),
            actor_id=actor_id,
            idempotency_key=key,
            request_hash=digest,
            status_code=status_code,
            response_body=body,
        )
    )


def authorize_integration(request: Request, raw_body: bytes) -> None:
    signature = request.headers.get("X-Call-Webhook-Signature")
    if signature:
        verify_webhook_signature(raw_body, signature)
        return
    authorization = request.headers.get("Authorization")
    if authorization and authorization.startswith("Bearer ") and service_token_matches(authorization.removeprefix("Bearer ").strip()):
        return
    if authorization:
        raise APIError(
            403,
            "INTEGRATION_SOURCE_UNTRUSTED",
            "This endpoint accepts trusted telephony integrations, not interactive user tokens",
        )
    raise APIError(401, "WEBHOOK_SIGNATURE_MISSING", "A webhook signature or service token is required")
