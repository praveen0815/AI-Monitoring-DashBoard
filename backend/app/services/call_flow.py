"""Call lifecycle shared by both calling workflows."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import APIError
from app.models import EmployeeCustomerCall, ManagementCall
from app.services.ids import new_id
from app.services.telephony import ACTIVE_STATUSES, TERMINAL_STATUSES, MockTelephonyProvider, assert_transition


def recording_reference_for(call_id: str) -> str:
    return f"rec://internal/{call_id}"


def apply_status(
    call: ManagementCall | EmployeeCustomerCall,
    status: str,
    *,
    duration_seconds: int | None = None,
    failure_reason: str | None = None,
    recording_available: bool = False,
) -> None:
    assert_transition(call.status, status)
    if call.status == status:
        return
    now = datetime.now(timezone.utc)
    call.status = status
    call.updated_at = now
    if status == "CONNECTED" and call.connected_at is None:
        call.connected_at = now
    if failure_reason:
        call.failure_reason = failure_reason
    if status in TERMINAL_STATUSES:
        call.ended_at = now
        call.outcome = status
        if status == "COMPLETED":
            if duration_seconds is not None:
                call.duration_seconds = duration_seconds
            elif call.connected_at is not None:
                call.duration_seconds = max(int((now - call.connected_at).total_seconds()), 0)
            if recording_available:
                call.recording_reference = recording_reference_for(call.id)


def ensure_no_active_management_call(db: Session, employee_id: str) -> None:
    existing = db.scalar(
        select(ManagementCall).where(
            ManagementCall.employee_id == employee_id,
            ManagementCall.status.in_(ACTIVE_STATUSES),
        )
    )
    if existing is not None:
        raise APIError(
            409,
            "ACTIVE_CALL_EXISTS",
            "This employee already has an active management call",
            {"call_id": existing.id},
        )


def ensure_no_active_employee_call(db: Session, employee_id: str, customer_id: str) -> None:
    existing = db.scalar(
        select(EmployeeCustomerCall).where(
            EmployeeCustomerCall.status.in_(ACTIVE_STATUSES),
            (EmployeeCustomerCall.employee_id == employee_id) | (EmployeeCustomerCall.customer_id == customer_id),
        )
    )
    if existing is not None:
        raise APIError(
            409,
            "ACTIVE_CALL_EXISTS",
            "An active customer call already exists for this employee or customer",
            {"call_id": existing.id},
        )


def sync_provider_status(call: ManagementCall | EmployeeCustomerCall, telephony: MockTelephonyProvider) -> None:
    if not call.provider_call_id or call.status in TERMINAL_STATUSES:
        return
    result = telephony.get_status(call.provider_call_id)
    apply_status(
        call,
        result.status,
        duration_seconds=result.duration_seconds,
        failure_reason=result.failure_reason,
        recording_available=result.recording_available,
    )


def find_call_by_provider(db: Session, provider_call_id: str):
    management = db.scalar(select(ManagementCall).where(ManagementCall.provider_call_id == provider_call_id))
    if management is not None:
        return "MANAGEMENT", management
    employee_call = db.scalar(
        select(EmployeeCustomerCall).where(EmployeeCustomerCall.provider_call_id == provider_call_id)
    )
    if employee_call is not None:
        return "EMPLOYEE_CUSTOMER", employee_call
    return None, None


def locate_call(db: Session, call_id: str):
    management = db.get(ManagementCall, call_id)
    if management is not None:
        return "MANAGEMENT", management
    employee_call = db.get(EmployeeCustomerCall, call_id)
    if employee_call is not None:
        return "EMPLOYEE_CUSTOMER", employee_call
    raise APIError(404, "CALL_NOT_FOUND", "Call was not found")


def new_call_id(prefix: str) -> str:
    return new_id(prefix)
