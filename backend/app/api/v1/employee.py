from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import (
    get_db,
    get_telephony,
    replay_or_none,
    request_hash,
    require_employee,
    require_idempotency_key,
    store_idempotency,
)
from app.api.serializers import (
    customer_out,
    employee_detail,
    employee_created,
    follow_up_out,
    loan_out,
    status_out,
    touch,
)
from app.core.errors import APIError
from app.models import (
    Branch,
    CallSummary,
    Customer,
    Employee,
    EmployeeCustomerCall,
    FollowUp,
    Loan,
    Principal,
)
from app.schemas import (
    CallCreatedOut,
    CallDetailOut,
    CallEndOut,
    CallStatusOut,
    CustomerOut,
    EmployeeCallCreate,
    EmployeeProfileOut,
    FollowUpCreate,
    FollowUpOut,
    FollowUpPatch,
    LoanOut,
    Page,
    PermissionsOut,
)
from app.services.access import (
    PERMISSIONS,
    require_own_employee_call,
    require_visible_customer,
    visible_customers_stmt,
)
from app.services.audit import write_audit
from app.services.call_flow import apply_status, ensure_no_active_employee_call, new_call_id, sync_provider_status
from app.services.ids import new_id
from app.services.telephony import ACTIVE_STATUSES, MockTelephonyProvider

router = APIRouter(prefix="/employee", tags=["Employee calling"])


def _page_bounds(page: int, page_size: int) -> tuple[int, int]:
    return max(page, 1), min(max(page_size, 1), 100)


def _actor(context: tuple[Principal, Employee]) -> tuple[Principal, Employee]:
    return context


def _apply_dates(stmt, column, date_from: date | None, date_to: date | None):
    if date_from is not None:
        stmt = stmt.where(column >= datetime.combine(date_from, time.min))
    if date_to is not None:
        stmt = stmt.where(column < datetime.combine(date_to + timedelta(days=1), time.min))
    return stmt


def _profile(db: Session, employee: Employee) -> EmployeeProfileOut:
    branch = db.get(Branch, employee.branch_id)
    access = {
        "COLLECTION_AGENT": "assigned_customers",
        "BRANCH_MANAGER": "branch_customers",
        "BRANCH_STAFF": "assigned_or_explicitly_granted_customers",
    }[employee.role]
    return EmployeeProfileOut(
        employee_id=employee.id,
        employee_name=employee.name,
        role=employee.role,
        branch_id=employee.branch_id,
        branch_name=branch.name if branch else employee.branch_id,
        employment_status=employee.status,
        assigned_customer_access=access,
    )


@router.get("/me", response_model=EmployeeProfileOut)
def me(
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> EmployeeProfileOut:
    _principal, employee = _actor(context)
    return _profile(db, employee)


@router.get("/me/permissions", response_model=PermissionsOut)
def my_permissions(context: tuple[Principal, Employee] = Depends(require_employee)) -> PermissionsOut:
    _principal, employee = _actor(context)
    return PermissionsOut(
        employee_id=employee.id,
        role=employee.role,
        permissions=PERMISSIONS.get(employee.role, []),
    )


@router.get("/customers", response_model=Page[CustomerOut])
def list_customers(
    q: str | None = None,
    branch_id: str | None = None,
    overdue: bool | None = None,
    assigned_only: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> Page[CustomerOut]:
    _principal, employee = _actor(context)
    if branch_id and branch_id != employee.branch_id and employee.role != "BRANCH_MANAGER":
        raise APIError(403, "BRANCH_ACCESS_DENIED", "You cannot filter another branch")
    if branch_id and employee.role == "BRANCH_MANAGER" and branch_id != employee.branch_id:
        raise APIError(403, "BRANCH_ACCESS_DENIED", "Managers can only filter their own branch")
    stmt = visible_customers_stmt(employee)
    if q:
        term = f"%{q.strip()}%"
        stmt = stmt.where(or_(Customer.name.ilike(term), Customer.id.ilike(term)))
    if branch_id:
        stmt = stmt.where(Customer.branch_id == branch_id)
    if overdue:
        stmt = stmt.where(Customer.status == "OVERDUE")
    if assigned_only:
        stmt = stmt.where(Customer.assigned_employee_id == employee.id)
    page, page_size = _page_bounds(page, page_size)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(Customer.name).offset((page - 1) * page_size).limit(page_size)).all()
    return Page(
        items=[customer_out(db, row) for row in rows],
        page=page,
        page_size=page_size,
        total=int(total),
    )


@router.get("/customers/{customer_id}", response_model=CustomerOut)
def get_customer(
    customer_id: str,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> CustomerOut:
    principal, employee = _actor(context)
    customer = require_visible_customer(db, employee, customer_id)
    write_audit(db, principal, "CUSTOMER_RECORD_READ", "customer", customer.id, {"fields": ["profile", "masked_phone"]})
    db.commit()
    return customer_out(db, customer)


@router.get("/customers/{customer_id}/loans", response_model=list[LoanOut])
def customer_loans(
    customer_id: str,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> list[LoanOut]:
    principal, employee = _actor(context)
    customer = require_visible_customer(db, employee, customer_id)
    loans = db.scalars(select(Loan).where(Loan.customer_id == customer.id)).all()
    write_audit(db, principal, "CUSTOMER_LOAN_READ", "customer", customer.id, {"loan_count": len(loans)})
    db.commit()
    return [loan_out(loan) for loan in loans]


@router.post("/calls", response_model=CallCreatedOut, status_code=201)
def create_customer_call(
    body: EmployeeCallCreate,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    idempotency_key: str = Depends(require_idempotency_key),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallCreatedOut | JSONResponse:
    principal, employee = _actor(context)
    digest = request_hash(body.model_dump(mode="json"))
    replay = replay_or_none(db, principal.id, idempotency_key, digest)
    if replay is not None:
        return replay
    if employee.status != "ACTIVE":
        raise APIError(403, "EMPLOYEE_NOT_ACTIVE", "Only active employees can initiate customer calls")
    customer = require_visible_customer(db, employee, body.customer_id)
    ensure_no_active_employee_call(db, employee.id, customer.id)
    loan = db.scalar(select(Loan).where(Loan.customer_id == customer.id))
    call = EmployeeCustomerCall(
        id=new_call_id("ECALL"),
        employee_id=employee.id,
        customer_id=customer.id,
        branch_id=customer.branch_id,
        loan_id=loan.id if loan else None,
        call_reason=body.call_reason.value,
        status="INITIATING",
        idempotency_key=idempotency_key,
        started_at=datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    result = telephony.initiate(internal_call_id=call.id, destination_e164=customer.phone_e164)
    call.provider_call_id = result.provider_call_id
    if result.status != "INITIATING":
        apply_status(call, result.status, failure_reason=result.failure_reason)
    db.add(call)
    db.flush()
    payload = employee_created(call).model_dump(mode="json")
    store_idempotency(db, principal.id, idempotency_key, digest, 201, payload)
    write_audit(
        db,
        principal,
        "EMPLOYEE_CALL_INITIATED",
        "employee_customer_call",
        call.id,
        {"customer_id": customer.id, "status": call.status},
    )
    db.commit()
    return employee_created(call)


def _call_query(employee: Employee):
    stmt = select(EmployeeCustomerCall).outerjoin(
        CallSummary, CallSummary.employee_call_id == EmployeeCustomerCall.id
    )
    if employee.role == "BRANCH_MANAGER":
        return stmt.where(EmployeeCustomerCall.branch_id == employee.branch_id)
    return stmt.where(EmployeeCustomerCall.employee_id == employee.id)


@router.get("/calls", response_model=Page[CallDetailOut])
def list_calls(
    branch_id: str | None = None,
    employee_id: str | None = None,
    customer_id: str | None = None,
    outcome: str | None = None,
    call_type: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> Page[CallDetailOut]:
    if call_type and call_type != "EMPLOYEE_CUSTOMER":
        raise APIError(422, "INVALID_CALL_TYPE", "Employee call lists only include EMPLOYEE_CUSTOMER calls")
    _principal, employee = _actor(context)
    return _history(
        db,
        employee,
        telephony,
        branch_id=branch_id,
        employee_id=employee_id,
        customer_id=customer_id,
        outcome=outcome,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


@router.get("/call-history", response_model=Page[CallDetailOut])
def call_history(
    branch_id: str | None = None,
    employee_id: str | None = None,
    customer_id: str | None = None,
    outcome: str | None = None,
    call_type: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> Page[CallDetailOut]:
    if call_type and call_type != "EMPLOYEE_CUSTOMER":
        raise APIError(422, "INVALID_CALL_TYPE", "Employee call history only includes EMPLOYEE_CUSTOMER calls")
    _principal, employee = _actor(context)
    return _history(
        db,
        employee,
        telephony,
        branch_id=branch_id,
        employee_id=employee_id,
        customer_id=customer_id,
        outcome=outcome,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


def _history(
    db: Session,
    employee: Employee,
    telephony: MockTelephonyProvider,
    *,
    branch_id: str | None,
    employee_id: str | None,
    customer_id: str | None,
    outcome: str | None,
    date_from: date | None,
    date_to: date | None,
    page: int,
    page_size: int,
) -> Page[CallDetailOut]:
    if branch_id and branch_id != employee.branch_id:
        raise APIError(403, "BRANCH_ACCESS_DENIED", "You cannot view calls for another branch")
    if employee_id and employee.role != "BRANCH_MANAGER" and employee_id != employee.id:
        raise APIError(403, "CALL_ACCESS_DENIED", "You can only view your own calls")
    if employee_id and employee.role == "BRANCH_MANAGER":
        target = db.get(Employee, employee_id)
        if target is None or target.branch_id != employee.branch_id:
            raise APIError(404, "EMPLOYEE_NOT_FOUND", "Employee was not found in your branch")
    if customer_id:
        require_visible_customer(db, employee, customer_id)
    stmt = _call_query(employee)
    if employee_id:
        stmt = stmt.where(EmployeeCustomerCall.employee_id == employee_id)
    if customer_id:
        stmt = stmt.where(EmployeeCustomerCall.customer_id == customer_id)
    if outcome:
        stmt = stmt.where(or_(EmployeeCustomerCall.outcome == outcome, CallSummary.call_outcome == outcome))
    stmt = _apply_dates(stmt, EmployeeCustomerCall.created_at, date_from, date_to)
    page, page_size = _page_bounds(page, page_size)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(EmployeeCustomerCall.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    for row in rows:
        sync_provider_status(row, telephony)
    db.commit()
    return Page(
        items=[employee_detail(db, row) for row in rows],
        page=page,
        page_size=page_size,
        total=int(total),
    )


@router.get("/calls/{call_id}", response_model=CallDetailOut)
def get_call(
    call_id: str,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallDetailOut:
    _principal, employee = _actor(context)
    from app.services.access import require_employee_call

    call = require_employee_call(db, employee, call_id)
    sync_provider_status(call, telephony)
    db.commit()
    return employee_detail(db, call)


@router.get("/calls/{call_id}/status", response_model=CallStatusOut)
def get_call_status(
    call_id: str,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallStatusOut:
    _principal, employee = _actor(context)
    from app.services.access import require_employee_call

    call = require_employee_call(db, employee, call_id)
    sync_provider_status(call, telephony)
    db.commit()
    return status_out(call)


@router.post("/calls/{call_id}/end", response_model=CallEndOut)
def end_call(
    call_id: str,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallEndOut:
    principal, employee = _actor(context)
    call = require_own_employee_call(db, employee, call_id)
    if not call.provider_call_id:
        raise APIError(409, "CALL_NOT_TERMINABLE", "The provider did not accept this call")
    if call.status not in ACTIVE_STATUSES and call.status not in {"COMPLETED", "FAILED", "NO_ANSWER", "CANCELLED"}:
        raise APIError(409, "CALL_NOT_TERMINABLE", "This call cannot be terminated")
    result = telephony.end_call(call.provider_call_id)
    if result.terminated and result.status != call.status:
        apply_status(
            call,
            result.status,
            duration_seconds=result.duration_seconds,
            failure_reason=result.failure_reason,
            recording_available=result.recording_available,
        )
    write_audit(
        db,
        principal,
        "EMPLOYEE_CALL_END_REQUESTED",
        "employee_customer_call",
        call.id,
        {"provider_terminated": result.terminated, "provider_status": result.status, "stored_status": call.status},
    )
    db.commit()
    from app.api.serializers import end_out

    return end_out(call, result.terminated, result.status)


@router.get("/follow-ups", response_model=Page[FollowUpOut])
def list_follow_ups(
    status: str | None = None,
    customer_id: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> Page[FollowUpOut]:
    _principal, employee = _actor(context)
    stmt = select(FollowUp).where(FollowUp.assigned_employee_id == employee.id)
    if status:
        stmt = stmt.where(FollowUp.status == status)
    if customer_id:
        require_visible_customer(db, employee, customer_id)
        stmt = stmt.where(FollowUp.customer_id == customer_id)
    page, page_size = _page_bounds(page, page_size)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(FollowUp.follow_up_date).offset((page - 1) * page_size).limit(page_size)).all()
    return Page(items=[follow_up_out(row) for row in rows], page=page, page_size=page_size, total=int(total))


@router.post("/follow-ups", response_model=FollowUpOut, status_code=201)
def create_follow_up(
    body: FollowUpCreate,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> FollowUpOut:
    principal, employee = _actor(context)
    customer = require_visible_customer(db, employee, body.customer_id)
    if body.call_id:
        call = require_own_employee_call(db, employee, body.call_id)
        if call.customer_id != customer.id:
            raise APIError(422, "CALL_CUSTOMER_MISMATCH", "The call does not belong to this customer")
    row = FollowUp(
        id=new_id("FU"),
        customer_id=customer.id,
        employee_call_id=body.call_id,
        assigned_employee_id=employee.id,
        branch_id=customer.branch_id,
        promised_amount=body.promised_amount,
        follow_up_date=body.follow_up_date,
        status="OPEN",
        notes=body.notes,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    db.add(row)
    write_audit(db, principal, "FOLLOW_UP_CREATED", "follow_up", row.id, {"customer_id": customer.id})
    db.commit()
    return follow_up_out(row)


@router.patch("/follow-ups/{follow_up_id}", response_model=FollowUpOut)
def patch_follow_up(
    follow_up_id: str,
    body: FollowUpPatch,
    context: tuple[Principal, Employee] = Depends(require_employee),
    db: Session = Depends(get_db),
) -> FollowUpOut:
    principal, employee = _actor(context)
    row = db.get(FollowUp, follow_up_id)
    if row is None or row.assigned_employee_id != employee.id:
        raise APIError(404, "FOLLOW_UP_NOT_FOUND", "Follow-up was not found")
    if body.status is not None:
        row.status = body.status.value
    if body.follow_up_date is not None:
        row.follow_up_date = body.follow_up_date
    if body.promised_amount is not None:
        row.promised_amount = body.promised_amount
    if body.notes is not None:
        row.notes = body.notes
    touch(row)
    write_audit(db, principal, "FOLLOW_UP_UPDATED", "follow_up", row.id, {"status": row.status})
    db.commit()
    return follow_up_out(row)
