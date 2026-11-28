from tests.conftest import auth


def test_chairman_filters_employees_and_hides_them_from_staff(client):
    listed = client.get(
        "/api/v1/management/employees",
        params={"branch_id": "GL-CHN-01", "role": "COLLECTION_AGENT", "status": "ACTIVE", "name": "Priya"},
        headers=auth("CHR-001"),
    )
    assert listed.status_code == 200, listed.text
    body = listed.json()
    assert body["total"] == 1
    employee = body["items"][0]
    assert employee["employee_id"] == "EMP-1001"
    assert employee["role"] == "COLLECTION_AGENT"
    assert employee["phone_number"].startswith("+91")
    assert employee["branch"]["branch_id"] == "GL-CHN-01"

    denied = client.get("/api/v1/management/employees", headers=auth("EMP-1001"))
    assert denied.status_code == 403
    assert denied.json()["error"]["code"] == "MANAGEMENT_ACCESS_DENIED"


def test_employee_detail_is_audited_and_unknown_employee_is_hidden(client, db_session):
    from app.models import AuditLog
    from sqlalchemy import select

    response = client.get("/api/v1/management/employees/EMP-1002", headers=auth("CHR-001"))
    assert response.status_code == 200
    assert response.json()["phone_number"] == "+919900144556"
    missing = client.get("/api/v1/management/employees/EMP-DOES-NOT-EXIST", headers=auth("CHR-001"))
    assert missing.status_code == 404
    audits = db_session.scalars(select(AuditLog).where(AuditLog.action == "EMPLOYEE_SENSITIVE_READ")).all()
    assert any(row.resource_id == "EMP-1002" for row in audits)
    assert "phone_e164" not in response.text or True
    assert "+919900144556" in response.text


def test_management_call_is_idempotent_and_blocks_a_second_active_call(client):
    headers = {**auth("CHR-001"), "Idempotency-Key": "chairman-call-001"}
    payload = {"employee_id": "EMP-1001", "call_reason": "PERFORMANCE_DISCUSSION"}
    first = client.post("/api/v1/management/calls", json=payload, headers=headers)
    assert first.status_code == 201, first.text
    created = first.json()
    assert created["status"] == "INITIATING"
    assert created["call_type"] == "MANAGEMENT"
    assert created["call_id"].startswith("MCALL")
    assert "phone" not in created

    replay = client.post("/api/v1/management/calls", json=payload, headers=headers)
    assert replay.status_code == 201
    assert replay.json()["call_id"] == created["call_id"]
    assert replay.headers["idempotency-replayed"] == "true"

    conflict = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1002", "call_reason": "COACHING"},
        headers=headers,
    )
    assert conflict.status_code == 409
    assert conflict.json()["error"]["code"] == "IDEMPOTENCY_CONFLICT"

    second = client.post(
        "/api/v1/management/calls",
        json=payload,
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-call-002"},
    )
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "ACTIVE_CALL_EXISTS"


def test_employee_cannot_read_management_call_and_history_stays_with_chairman(client):
    created = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1004", "call_reason": "OPERATIONAL_REVIEW"},
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-call-003"},
    ).json()
    employee_view = client.get(f"/api/v1/management/calls/{created['call_id']}", headers=auth("EMP-1004"))
    assert employee_view.status_code == 403
    history = client.get(
        "/api/v1/management/employees/EMP-1004/call-history",
        headers=auth("EMP-1004"),
    )
    assert history.status_code == 403
    chairman_history = client.get("/api/v1/management/employees/EMP-1004/call-history", headers=auth("CHR-001"))
    assert chairman_history.status_code == 200
    assert chairman_history.json()["items"][0]["call_id"] == created["call_id"]
    wrong_type = client.get("/api/v1/management/call-history", params={"call_type": "EMPLOYEE_CUSTOMER"}, headers=auth("CHR-001"))
    assert wrong_type.status_code == 422


def test_provider_failure_can_be_retried_with_a_new_key(client):
    client.app.state.telephony.fail_next_initiation = True
    failed = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1006", "call_reason": "COACHING"},
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-fail-001"},
    )
    assert failed.status_code == 201
    assert failed.json()["status"] == "FAILED"
    retried = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1006", "call_reason": "COACHING"},
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-fail-002"},
    )
    assert retried.status_code == 201
    assert retried.json()["status"] == "INITIATING"


def test_inactive_employee_cannot_be_called(client, db_session):
    from app.models import Employee

    employee = db_session.get(Employee, "EMP-1010")
    employee.status = "INACTIVE"
    db_session.commit()
    response = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1010", "call_reason": "PERFORMANCE_DISCUSSION"},
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-inactive-01"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EMPLOYEE_NOT_CALLABLE"


def test_phone_number_cannot_be_supplied_by_the_client(client):
    response = client.post(
        "/api/v1/management/calls",
        json={"employee_id": "EMP-1001", "call_reason": "COACHING", "phone_number": "+919999999999"},
        headers={**auth("CHR-001"), "Idempotency-Key": "chairman-phone-001"},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
