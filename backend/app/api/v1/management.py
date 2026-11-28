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
    require_chairman,
    require_idempotency_key,
    store_idempotency,
)
from app.api.serializers import employee_out, management_created, management_detail, status_out
from app.core.config import settings
from app.core.errors import APIError
from app.models import Branch, CallSummary, Employee, ManagementCall, Principal
from app.schemas import (
    CallCreatedOut,
    CallDetailOut,
    CallStatusOut,
    EmployeeOut,
    ManagementCallCreate,
    Page,
)
from app.services.access import CALLING_ROLES, require_management_call
from app.services.audit import write_audit
from app.services.call_flow import (
    apply_status,
    ensure_no_active_management_call,
    new_call_id,
    sync_provider_status,
)
from app.services.telephony import MockTelephonyProvider

router = APIRouter(prefix="/management", tags=["Management calling"])


def _page_bounds(page: int, page_size: int) -> tuple[int, int]:
    return max(page, 1), min(max(page_size, 1), 100)


def _apply_dates(stmt, column, date_from: date | None, date_to: date | None):
    if date_from is not None:
        stmt = stmt.where(column >= datetime.combine(date_from, time.min))
    if date_to is not None:
        stmt = stmt.where(column < datetime.combine(date_to + timedelta(days=1), time.min))
    return stmt


@router.get("/employees", response_model=Page[EmployeeOut])
def list_employees(
    branch_id: str | None = None,
    role: str | None = None,
    status: str | None = None,
    name: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
) -> Page[EmployeeOut]:
    stmt = select(Employee).where(Employee.role.in_(CALLING_ROLES))
    if branch_id:
        stmt = stmt.where(Employee.branch_id == branch_id)
    if role:
        stmt = stmt.where(Employee.role == role)
    if status:
        stmt = stmt.where(Employee.status == status)
    if name:
        stmt = stmt.where(Employee.name.ilike(f"%{name.strip()}%"))
    page, page_size = _page_bounds(page, page_size)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(Employee.name).offset((page - 1) * page_size).limit(page_size)).all()
    write_audit(db, chairman, "EMPLOYEE_DIRECTORY_READ", "employee_directory", "list", {"count": len(rows)})
    db.commit()
    return Page(
        items=[employee_out(db, row, include_phone=True) for row in rows],
        page=page,
        page_size=page_size,
        total=int(total),
    )


@router.get("/employees/{employee_id}", response_model=EmployeeOut)
def get_employee(
    employee_id: str,
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
) -> EmployeeOut:
    employee = db.get(Employee, employee_id)
    if employee is None or employee.role not in CALLING_ROLES:
        raise APIError(404, "EMPLOYEE_NOT_FOUND", "Employee was not found")
    write_audit(
        db,
        chairman,
        "EMPLOYEE_SENSITIVE_READ",
        "employee",
        employee.id,
        {"fields": ["phone_number"]},
    )
    db.commit()
    return employee_out(db, employee, include_phone=True)


@router.post("/calls", response_model=CallCreatedOut, status_code=201)
def create_management_call(
    body: ManagementCallCreate,
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    idempotency_key: str = Depends(require_idempotency_key),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallCreatedOut | JSONResponse:
    digest = request_hash(body.model_dump(mode="json"))
    replay = replay_or_none(db, chairman.id, idempotency_key, digest)
    if replay is not None:
        return replay
    employee = db.get(Employee, body.employee_id)
    if employee is None or employee.role not in CALLING_ROLES:
        raise APIError(404, "EMPLOYEE_NOT_FOUND", "Employee was not found")
    if employee.status == "INACTIVE":
        raise APIError(409, "EMPLOYEE_NOT_CALLABLE", "Inactive employees cannot be called")
    ensure_no_active_management_call(db, employee.id)
    call = ManagementCall(
        id=new_call_id("MCALL"),
        chairman_id=chairman.id,
        employee_id=employee.id,
        branch_id=employee.branch_id,
        call_reason=body.call_reason.value,
        status="INITIATING",
        summary_enabled=settings.management_summary_enabled,
        idempotency_key=idempotency_key,
        started_at=datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    result = telephony.initiate(internal_call_id=call.id, destination_e164=employee.phone_e164)
    call.provider_call_id = result.provider_call_id
    if result.status != "INITIATING":
        apply_status(call, result.status, failure_reason=result.failure_reason)
    db.add(call)
    db.flush()
    payload = management_created(call).model_dump(mode="json")
    store_idempotency(db, chairman.id, idempotency_key, digest, 201, payload)
    write_audit(
        db,
        chairman,
        "MANAGEMENT_CALL_INITIATED",
        "management_call",
        call.id,
        {"employee_id": employee.id, "status": call.status},
    )
    db.commit()
    return management_created(call)


@router.get("/calls", response_model=Page[CallDetailOut])
def list_management_calls(
    branch_id: str | None = None,
    employee_id: str | None = None,
    outcome: str | None = None,
    call_type: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> Page[CallDetailOut]:
    if call_type and call_type != "MANAGEMENT":
        raise APIError(422, "INVALID_CALL_TYPE", "Management call lists only include MANAGEMENT calls")
    return _history(
        db,
        chairman,
        telephony,
        branch_id=branch_id,
        employee_id=employee_id,
        outcome=outcome,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


@router.get("/call-history", response_model=Page[CallDetailOut])
def management_history(
    branch_id: str | None = None,
    employee_id: str | None = None,
    customer_id: str | None = None,
    outcome: str | None = None,
    call_type: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> Page[CallDetailOut]:
    if customer_id:
        raise APIError(422, "INVALID_FILTER", "Management call history is not filtered by customer")
    if call_type and call_type != "MANAGEMENT":
        raise APIError(422, "INVALID_CALL_TYPE", "Management call history only includes MANAGEMENT calls")
    return _history(
        db,
        chairman,
        telephony,
        branch_id=branch_id,
        employee_id=employee_id,
        outcome=outcome,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


def _history(db, chairman, telephony, *, branch_id, employee_id, outcome, date_from, date_to, page, page_size):
    if branch_id and db.get(Branch, branch_id) is None:
        raise APIError(404, "BRANCH_NOT_FOUND", "Branch was not found")
    stmt = (
        select(ManagementCall)
        .outerjoin(CallSummary, CallSummary.management_call_id == ManagementCall.id)
        .where(ManagementCall.chairman_id == chairman.id)
    )
    if branch_id:
        stmt = stmt.where(ManagementCall.branch_id == branch_id)
    if employee_id:
        stmt = stmt.where(ManagementCall.employee_id == employee_id)
    if outcome:
        stmt = stmt.where(or_(ManagementCall.outcome == outcome, CallSummary.call_outcome == outcome))
    stmt = _apply_dates(stmt, ManagementCall.created_at, date_from, date_to)
    page, page_size = _page_bounds(page, page_size)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(ManagementCall.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    for row in rows:
        sync_provider_status(row, telephony)
    db.commit()
    return Page(
        items=[management_detail(db, row) for row in rows],
        page=page,
        page_size=page_size,
        total=int(total),
    )


@router.get("/employees/{employee_id}/call-history", response_model=Page[CallDetailOut])
def employee_management_history(
    employee_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> Page[CallDetailOut]:
    employee = db.get(Employee, employee_id)
    if employee is None or employee.role not in CALLING_ROLES:
        raise APIError(404, "EMPLOYEE_NOT_FOUND", "Employee was not found")
    return _history(
        db,
        chairman,
        telephony,
        branch_id=None,
        employee_id=employee.id,
        outcome=None,
        date_from=None,
        date_to=None,
        page=page,
        page_size=page_size,
    )


@router.get("/calls/{call_id}", response_model=CallDetailOut)
def get_management_call(
    call_id: str,
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallDetailOut:
    call = require_management_call(db, chairman.id, call_id)
    sync_provider_status(call, telephony)
    db.commit()
    return management_detail(db, call)


@router.get("/calls/{call_id}/status", response_model=CallStatusOut)
def get_management_call_status(
    call_id: str,
    db: Session = Depends(get_db),
    chairman: Principal = Depends(require_chairman),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> CallStatusOut:
    call = require_management_call(db, chairman.id, call_id)
    sync_provider_status(call, telephony)
    db.commit()
    return status_out(call)
