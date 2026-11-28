from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.models import CallSummary, CallTranscript, FollowUp
from app.services.summary import extract_customer_summary, extract_management_summary
from app.services.summary_jobs import apply_retention
from tests.conftest import advance, auth, now_iso


def test_extractor_does_not_invent_amounts_from_the_employee_side():
    invented = extract_customer_summary(
        [
            {"speaker": "EMPLOYEE", "text": "Your pending EMI is Rs 99999.", "spoken_at": "2026-11-25T10:00:00+00:00"},
            {"speaker": "CUSTOMER", "text": "Okay, I understand.", "spoken_at": "2026-11-25T10:00:05+00:00"},
        ]
    )
    assert invented["promised_amount"] is None
    assert invented["promised_date"] is None
    assert invented["delay_reason"] is None
    assert invented["call_outcome"] == "ACKNOWLEDGED"

    supported = extract_customer_summary(
        [
            {
                "speaker": "CUSTOMER",
                "text": "My salary was delayed. I will pay Rs 8,500 by 2026-11-28.",
                "spoken_at": "2026-11-25T10:01:00+00:00",
            },
            {
                "speaker": "EMPLOYEE",
                "text": "We will follow up on 2026-11-29.",
                "spoken_at": "2026-11-25T10:01:20+00:00",
            },
        ]
    )
    assert supported["call_outcome"] == "PAYMENT_PROMISED"
    assert supported["promised_amount"] == 8500
    assert supported["promised_date"].isoformat() == "2026-11-28"
    assert supported["follow_up_date"].isoformat() == "2026-11-29"
    assert supported["delay_reason"] == "Salary was delayed"
    assert "99999" not in supported["summary"]

    management = extract_management_summary(
        [
            {"speaker": "CHAIRMAN", "text": "Let us review branch performance.", "spoken_at": "2026-11-25T09:00:00+00:00"},
            {"speaker": "EMPLOYEE", "text": "I will submit the report.", "spoken_at": "2026-11-25T09:01:00+00:00"},
        ]
    )
    assert management["promised_amount"] is None
    assert management["delay_reason"] is None
    assert management["call_outcome"] == "DISCUSSION_HELD"


def _service_transcript(client, call_id: str, segments: list[dict]) -> None:
    response = client.post(
        f"/api/v1/calls/{call_id}/transcript",
        json={
            "language": "en",
            "consent_recorded": True,
            "submitted_at": now_iso(),
            "segments": segments,
        },
        headers={"Authorization": "Bearer dev-service-token"},
    )
    assert response.status_code == 201, response.text


def test_summary_generation_is_async_and_scoped(client):
    created = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10034", "call_reason": "EMI_COLLECTION"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "sum-call-0001"},
    ).json()
    advance(client, created["provider_call_id"], "CONNECTED")
    client.post(f"/api/v1/employee/calls/{created['call_id']}/end", headers=auth("EMP-1002"))

    early = client.post(f"/api/v1/calls/{created['call_id']}/summary/generate", headers=auth("EMP-1002"))
    assert early.status_code == 200, early.text
    assert early.json()["summary_status"] == "PROCESSING"
    failed = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("EMP-1002"))
    assert failed.json()["summary_status"] == "FAILED"

    user_transcript = client.post(
        f"/api/v1/calls/{created['call_id']}/transcript",
        json={
            "language": "en",
            "consent_recorded": True,
            "submitted_at": now_iso(),
            "segments": [{"speaker": "CUSTOMER", "text": "I will pay Rs 8500 by 2026-11-28.", "spoken_at": now_iso()}],
        },
        headers=auth("EMP-1002"),
    )
    assert user_transcript.status_code == 403

    _service_transcript(
        client,
        created["call_id"],
        [
            {"speaker": "CUSTOMER", "text": "My salary was delayed. I will pay Rs 8500 by 2026-11-28.", "spoken_at": now_iso()},
            {"speaker": "EMPLOYEE", "text": "We will follow up on 2026-11-29.", "spoken_at": now_iso()},
        ],
    )
    generated = client.post(f"/api/v1/calls/{created['call_id']}/summary/generate", headers=auth("EMP-1002"))
    assert generated.status_code == 200
    summary = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("EMP-1002"))
    body = summary.json()
    assert body["summary_status"] == "COMPLETED"
    assert body["call_outcome"] == "PAYMENT_PROMISED"
    assert body["promised_amount"] == 8500
    assert body["promised_date"] == "2026-11-28"
    assert body["follow_up_date"] == "2026-11-29"
    assert body["delay_reason"] == "Salary was delayed"
    assert "employee_response" not in body

    chairman = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("CHR-001"))
    assert chairman.status_code == 404
    transcript = client.get(f"/api/v1/calls/{created['call_id']}/transcript", headers=auth("CHR-001"))
    assert transcript.status_code == 404
    owner_transcript = client.get(f"/api/v1/calls/{created['call_id']}/transcript", headers=auth("EMP-1002"))
    assert owner_transcript.status_code == 200
    manager_transcript = client.get(f"/api/v1/calls/{created['call_id']}/transcript", headers=auth("EMP-1005"))
    assert manager_transcript.status_code == 404
    manager_summary = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("EMP-1005"))
    assert manager_summary.status_code == 200

    follow_ups = client.get("/api/v1/employee/follow-ups", headers=auth("EMP-1002"))
    assert follow_ups.json()["total"] == 1
    assert follow_ups.json()["items"][0]["promised_amount"] == 8500


def test_management_summary_omits_customer_commitment_fields(client):
    created = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1001", "call_reason": "PERFORMANCE_DISCUSSION"},
        headers={**auth("CHR-001"), "Idempotency-Key": "mgmt-sum-0001"},
    ).json()
    _service_transcript(
        client,
        created["call_id"],
        [
            {"speaker": "CHAIRMAN", "text": "Please review the Chennai collection book.", "spoken_at": now_iso()},
            {"speaker": "EMPLOYEE", "text": "I will close the open follow-ups.", "spoken_at": now_iso()},
        ],
    )
    client.post(f"/api/v1/calls/{created['call_id']}/summary/generate", headers=auth("CHR-001"))
    summary = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("CHR-001"))
    body = summary.json()
    assert body["call_type"] == "MANAGEMENT"
    assert body["summary_status"] == "COMPLETED"
    assert "promised_amount" not in body
    assert "promised_date" not in body
    assert "delay_reason" not in body
    assert "customer_response" not in body
    employee = client.get(f"/api/v1/calls/{created['call_id']}/summary", headers=auth("EMP-1001"))
    assert employee.status_code == 404
    employee_transcript = client.get(f"/api/v1/calls/{created['call_id']}/transcript", headers=auth("EMP-1001"))
    assert employee_transcript.status_code == 404


def test_summary_disabled_and_missing_consent(client):
    from app.core.config import settings

    settings.management_summary_enabled = False
    try:
        created = client.post(
            "/api/v1/management/calls",
            json={"employee_id": "EMP-1003", "call_reason": "COACHING"},
            headers={**auth("CHR-001"), "Idempotency-Key": "mgmt-sum-off-01"},
        ).json()
    finally:
        settings.management_summary_enabled = True
    blocked = client.post(f"/api/v1/calls/{created['call_id']}/summary/generate", headers=auth("CHR-001"))
    assert blocked.status_code == 409
    assert blocked.json()["error"]["code"] == "SUMMARY_DISABLED"

    customer_call = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10034", "call_reason": "FOLLOW_UP"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "consent-call-01"},
    ).json()
    refused = client.post(
        f"/api/v1/calls/{customer_call['call_id']}/transcript",
        json={
            "language": "en",
            "consent_recorded": False,
            "submitted_at": now_iso(),
            "segments": [{"speaker": "CUSTOMER", "text": "Hello", "spoken_at": now_iso()}],
        },
        headers={"Authorization": "Bearer dev-service-token"},
    )
    assert refused.status_code == 422
    assert refused.json()["error"]["code"] == "CONSENT_REQUIRED"


def test_retention_redacts_old_conversation_content(client, db_session):
    created = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10034", "call_reason": "EMI_COLLECTION"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "retain-call-01"},
    ).json()
    client.post(
        f"/api/v1/calls/{created['call_id']}/transcript",
        json={
            "language": "en",
            "consent_recorded": True,
            "submitted_at": now_iso(),
            "segments": [{"speaker": "CUSTOMER", "text": "Sensitive salary comment", "spoken_at": now_iso()}],
        },
        headers={"Authorization": "Bearer dev-service-token"},
    )
    transcript = db_session.scalar(select(CallTranscript).where(CallTranscript.employee_call_id == created["call_id"]))
    transcript.created_at = datetime.now(timezone.utc) - timedelta(days=400)
    db_session.commit()
    redacted = apply_retention(db_session, retention_days=365)
    db_session.commit()
    assert redacted >= 1
    db_session.refresh(transcript)
    assert transcript.redacted is True
    assert transcript.segments == []
    assert "Sensitive" not in str(transcript.segments)
