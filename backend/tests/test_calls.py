from datetime import date, timedelta

from tests.conftest import advance, auth, now_iso, signed_json


def _start_customer_call(client, principal="EMP-1002", customer="CUS-10034", key="agent-call-0001"):
    response = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": customer, "call_reason": "EMI_COLLECTION"},
        headers={**auth(principal), "Idempotency-Key": key},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_customer_call_uses_the_stored_number_and_rejects_a_client_number(client):
    rejected = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10034", "call_reason": "EMI_COLLECTION", "phone_number": "+910000000000"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "agent-phone-0001"},
    )
    assert rejected.status_code == 422
    created = _start_customer_call(client)
    assert created["customer_id"] == "CUS-10034"
    assert created["status"] == "INITIATING"
    assert "+919900144556" not in str(created)
    denied = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10021", "call_reason": "FOLLOW_UP"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "agent-call-0002"},
    )
    assert denied.status_code == 404


def test_end_call_uses_the_provider_result(client):
    created = _start_customer_call(client, key="agent-end-0001")
    advance(client, created["provider_call_id"], "CONNECTED")
    client.app.state.telephony.reject_termination = True
    rejected = client.post(f"/api/v1/employee/calls/{created['call_id']}/end", headers=auth("EMP-1002"))
    assert rejected.status_code == 200, rejected.text
    assert rejected.json()["provider_terminated"] is False
    assert rejected.json()["status"] == "CONNECTED"
    status = client.get(f"/api/v1/employee/calls/{created['call_id']}/status", headers=auth("EMP-1002"))
    assert status.json()["status"] == "CONNECTED"

    client.app.state.telephony.reject_termination = False
    ended = client.post(f"/api/v1/employee/calls/{created['call_id']}/end", headers=auth("EMP-1002"))
    assert ended.json()["provider_terminated"] is True
    assert ended.json()["status"] == "COMPLETED"
    assert ended.json()["duration_seconds"] >= 1
    detail = client.get(f"/api/v1/employee/calls/{created['call_id']}", headers=auth("EMP-1002"))
    assert detail.json()["recording_reference"].startswith("rec://internal/")
    assert "http" not in detail.json()["recording_reference"]


def test_user_token_cannot_forge_provider_status(client):
    created = _start_customer_call(client, key="agent-forge-0001")
    forged = client.post(
        "/api/v1/integrations/telephony/events",
        json={"provider_call_id": created["provider_call_id"], "status": "COMPLETED", "event_time": now_iso()},
        headers=auth("EMP-1002"),
    )
    assert forged.status_code == 403
    assert forged.json()["error"]["code"] == "INTEGRATION_SOURCE_UNTRUSTED"
    current = client.get(f"/api/v1/employee/calls/{created['call_id']}/status", headers=auth("EMP-1002"))
    assert current.json()["status"] == "INITIATING"


def test_unsigned_webhook_is_rejected_and_illegal_transition_does_not_stick(client):
    created = _start_customer_call(client, key="agent-hook-0001")
    bad = client.post(
        "/api/v1/integrations/telephony/events",
        json={"provider_call_id": created["provider_call_id"], "status": "RINGING", "event_time": now_iso()},
    )
    assert bad.status_code == 401
    advance(client, created["provider_call_id"], "CONNECTED")
    advance(client, created["provider_call_id"], "COMPLETED", duration=42)
    raw, headers = signed_json(
        {"provider_call_id": created["provider_call_id"], "status": "RINGING", "event_time": now_iso()}
    )
    illegal = client.post("/api/v1/integrations/telephony/events", content=raw, headers=headers)
    assert illegal.status_code == 409
    assert illegal.json()["error"]["code"] == "ILLEGAL_STATUS_TRANSITION"
    status = client.get(f"/api/v1/employee/calls/{created['call_id']}/status", headers=auth("EMP-1002"))
    assert status.json()["status"] == "COMPLETED"
    assert status.json()["duration_seconds"] == 42


def test_duplicate_active_customer_call_is_blocked_until_it_ends(client):
    _start_customer_call(client, key="agent-dup-0001")
    duplicate = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10034", "call_reason": "PAYMENT_REMINDER"},
        headers={**auth("EMP-1002"), "Idempotency-Key": "agent-dup-0002"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "ACTIVE_CALL_EXISTS"


def test_branch_history_does_not_cross_branches(client):
    created = _start_customer_call(client, key="agent-hist-0001")
    own = client.get("/api/v1/employee/call-history", headers=auth("EMP-1002"))
    assert own.json()["items"][0]["call_id"] == created["call_id"]
    other_agent = client.get("/api/v1/employee/call-history", headers=auth("EMP-1001"))
    assert other_agent.json()["total"] == 0
    other_manager = client.get("/api/v1/employee/call-history", headers=auth("EMP-1003"))
    assert other_manager.json()["total"] == 0
    same_branch_manager = client.get(
        "/api/v1/employee/call-history",
        params={"employee_id": "EMP-1002", "branch_id": "GL-BLR-01", "customer_id": "CUS-10034"},
        headers=auth("EMP-1005"),
    )
    assert same_branch_manager.status_code == 200
    assert same_branch_manager.json()["items"][0]["call_id"] == created["call_id"]
    cross = client.get("/api/v1/employee/calls", params={"branch_id": "GL-CHN-01"}, headers=auth("EMP-1005"))
    assert cross.status_code == 403


def test_follow_up_is_private_to_the_assigned_employee(client):
    created = _start_customer_call(client, key="agent-fu-0001")
    advance(client, created["provider_call_id"], "CONNECTED")
    client.post(f"/api/v1/employee/calls/{created['call_id']}/end", headers=auth("EMP-1002"))
    saved = client.post(
        "/api/v1/employee/follow-ups",
        json={
            "customer_id": "CUS-10034",
            "call_id": created["call_id"],
            "promised_amount": 8500,
            "follow_up_date": (date.today() + timedelta(days=3)).isoformat(),
            "notes": "Customer asked for a reminder",
        },
        headers=auth("EMP-1002"),
    )
    assert saved.status_code == 201, saved.text
    follow_up_id = saved.json()["follow_up_id"]
    hidden = client.get("/api/v1/employee/follow-ups", headers=auth("EMP-1001"))
    assert hidden.json()["total"] == 0
    patched = client.patch(
        f"/api/v1/employee/follow-ups/{follow_up_id}",
        json={"status": "COMPLETED", "notes": "Payment posted"},
        headers=auth("EMP-1002"),
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "COMPLETED"
    stolen = client.patch(
        f"/api/v1/employee/follow-ups/{follow_up_id}",
        json={"status": "CANCELLED"},
        headers=auth("EMP-1005"),
    )
    assert stolen.status_code == 404
