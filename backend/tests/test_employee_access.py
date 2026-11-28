from tests.conftest import auth


def test_profile_ignores_a_role_selected_by_the_client(client):
    response = client.get("/api/v1/employee/me", params={"role": "BRANCH_MANAGER"}, headers=auth("EMP-1001"))
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["employee_id"] == "EMP-1001"
    assert body["role"] == "COLLECTION_AGENT"
    assert body["branch_id"] == "GL-CHN-01"
    assert body["assigned_customer_access"] == "assigned_customers"
    permissions = client.get("/api/v1/employee/me/permissions", headers=auth("EMP-1001"))
    assert "customer.read.assigned" in permissions.json()["permissions"]
    assert "customer.read.branch" not in permissions.json()["permissions"]
    chairman = client.get("/api/v1/employee/me", headers=auth("CHR-001"))
    assert chairman.status_code == 403


def test_collection_agent_sees_only_assigned_customers(client):
    own = client.get("/api/v1/employee/customers", headers=auth("EMP-1001"))
    assert own.status_code == 200
    ids = {item["customer_id"] for item in own.json()["items"]}
    assert ids == {"CUS-10021"}
    hidden = client.get("/api/v1/employee/customers/CUS-10034", headers=auth("EMP-1001"))
    assert hidden.status_code == 404
    assert "+919840011221" not in own.text
    assert own.json()["items"][0]["phone_masked"].endswith("1221")


def test_branch_manager_is_limited_to_one_branch(client):
    chennai = client.get("/api/v1/employee/customers", headers=auth("EMP-1003"))
    ids = {item["customer_id"] for item in chennai.json()["items"]}
    assert "CUS-10021" in ids
    assert "CUS-10160" in ids
    assert "CUS-10034" not in ids
    other_branch = client.get("/api/v1/employee/customers", params={"branch_id": "GL-BLR-01"}, headers=auth("EMP-1003"))
    assert other_branch.status_code == 403
    assert other_branch.json()["error"]["code"] == "BRANCH_ACCESS_DENIED"
    overdue = client.get("/api/v1/employee/customers", params={"overdue": True}, headers=auth("EMP-1005"))
    overdue_ids = {item["customer_id"] for item in overdue.json()["items"]}
    assert "CUS-10034" in overdue_ids
    assert all(item["overdue"] for item in overdue.json()["items"])


def test_branch_staff_needs_assignment_or_an_explicit_grant(client):
    murali = client.get("/api/v1/employee/customers", headers=auth("EMP-1009"))
    assert {item["customer_id"] for item in murali.json()["items"]} == {"CUS-10082"}
    meena = client.get("/api/v1/employee/customers", headers=auth("EMP-1021"))
    assert {item["customer_id"] for item in meena.json()["items"]} == {"CUS-10160"}
    denied = client.get("/api/v1/employee/customers/CUS-10021", headers=auth("EMP-1021"))
    assert denied.status_code == 404
    loans = client.get("/api/v1/employee/customers/CUS-10160/loans", headers=auth("EMP-1021"))
    assert loans.status_code == 200
    assert loans.json()[0]["loan_id"] == "GL-30217"
    hidden_loans = client.get("/api/v1/employee/customers/CUS-10021/loans", headers=auth("EMP-1021"))
    assert hidden_loans.status_code == 404


def test_on_leave_employee_can_view_but_cannot_call(client):
    viewed = client.get("/api/v1/employee/customers/CUS-10091", headers=auth("EMP-1010"))
    assert viewed.status_code == 200
    called = client.post(
        "/api/v1/employee/calls",
        json={"customer_id": "CUS-10091", "call_reason": "EMI_COLLECTION"},
        headers={**auth("EMP-1010"), "Idempotency-Key": "leave-call-0001"},
    )
    assert called.status_code == 403
    assert called.json()["error"]["code"] == "EMPLOYEE_NOT_ACTIVE"


def test_customer_search_stays_inside_the_employee_book(client):
    found = client.get("/api/v1/employee/customers", params={"q": "Rohit"}, headers=auth("EMP-1002"))
    assert found.json()["total"] == 1
    assert found.json()["items"][0]["customer_id"] == "CUS-10034"
    empty = client.get("/api/v1/employee/customers", params={"q": "Rohit"}, headers=auth("EMP-1001"))
    assert empty.json()["total"] == 0
