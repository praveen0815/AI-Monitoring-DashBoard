import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["AUTO_CREATE_SCHEMA"] = "true"
os.environ["TOKEN_PEPPER"] = "dev-pepper"
os.environ["WEBHOOK_SECRET"] = "dev-webhook-secret"
os.environ["SERVICE_TOKEN"] = "dev-service-token"
os.environ["CALLING_PROVIDER"] = "mock"
os.environ["MANAGEMENT_SUMMARY_ENABLED"] = "true"

import hashlib
import hmac
import json
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.database import SessionLocal, engine
from app.main import app
from app.models import Base
from app.seed.demo_data import seed_demo


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo(db)
    finally:
        db.close()
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db_session(client):
    session = SessionLocal()
    yield session
    session.close()


def auth(principal_id: str) -> dict[str, str]:
    return {"Authorization": f"Bearer dev-{principal_id.lower()}"}


def signed_json(payload: dict) -> tuple[bytes, dict[str, str]]:
    raw = json.dumps(payload).encode()
    digest = hmac.new(settings.webhook_secret.encode(), raw, hashlib.sha256).hexdigest()
    headers = {
        "X-Call-Webhook-Signature": f"sha256={digest}",
        "Content-Type": "application/json",
    }
    return raw, headers


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def advance(client: TestClient, provider_call_id: str, status: str, duration: int | None = None) -> None:
    payload = {"provider_call_id": provider_call_id, "status": status, "event_time": now_iso()}
    if duration is not None:
        payload["duration_seconds"] = duration
    raw, headers = signed_json(payload)
    response = client.post("/api/v1/integrations/telephony/events", content=raw, headers=headers)
    assert response.status_code == 200, response.text
