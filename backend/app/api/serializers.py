from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import mask_phone
from app.models import Branch, CallSummary, Customer, Employee, EmployeeCustomerCall, FollowUp, Loan, ManagementCall
from app.schemas import (
    BranchRef,
    CallCreatedOut,
    CallDetailOut,
    CallEndOut,
    CallStatusOut,
    CustomerOut,
    CustomerSummaryOut,
    EmployeeOut,
    FollowUpOut,
    LoanOut,
    ManagementSummaryOut,
    TranscriptOut,
)


def _money(value) -> float | None:
    if value is None:
        return None
    return float(value)


def branch_ref(db: Session, branch_id: str) -> BranchRef:
    branch = db.get(Branch, branch_id)
    return BranchRef(
        branch_id=branch_id,
        branch_name=branch.name if branch else branch_id,
        city=branch.city if branch else "",
    )


def employee_out(db: Session, employee: Employee, *, include_phone: bool) -> EmployeeOut:
    return EmployeeOut(
        employee_id=employee.id,
        employee_name=employee.name,
        role=employee.role,
        branch=branch_ref(db, employee.branch_id),
        phone_number=employee.phone_e164 if include_phone else None,
        employment_status=employee.status,
    )


def customer_out(db: Session, customer: Customer) -> CustomerOut:
    return CustomerOut(
        customer_id=customer.id,
        customer_name=customer.name,
        branch=branch_ref(db, customer.branch_id),
        assigned_employee_id=customer.assigned_employee_id,
        status=customer.status,
        phone_masked=mask_phone(customer.phone_e164),
        overdue=customer.status == "OVERDUE",
    )


def loan_out(loan: Loan) -> LoanOut:
    return LoanOut(
        loan_id=loan.id,
        customer_id=loan.customer_id,
        product=loan.product,
        emi_amount=_money(loan.emi_amount) or 0,
        due_date=loan.due_date,
        outstanding=_money(loan.outstanding) or 0,
    )


def _summary_available(db: Session, call_type: str, call_id: str) -> bool:
    column = CallSummary.management_call_id if call_type == "MANAGEMENT" else CallSummary.employee_call_id
    summary = db.scalar(select(CallSummary).where(column == call_id, CallSummary.status == "COMPLETED"))
    return summary is not None


def management_created(call: ManagementCall) -> CallCreatedOut:
    return CallCreatedOut(
        call_id=call.id,
        call_type="MANAGEMENT",
        status=call.status,
        employee_id=call.employee_id,
        branch_id=call.branch_id,
        call_reason=call.call_reason,
        provider_call_id=call.provider_call_id,
        recording_reference=call.recording_reference,
        failure_reason=call.failure_reason,
        started_at=call.started_at,
        summary_enabled=call.summary_enabled,
    )


def management_detail(db: Session, call: ManagementCall) -> CallDetailOut:
    employee = db.get(Employee, call.employee_id)
    base = management_created(call).model_dump()
    return CallDetailOut(
        **base,
        chairman_id=call.chairman_id,
        employee_name=employee.name if employee else None,
        call_outcome=call.outcome,
        connected_at=call.connected_at,
        ended_at=call.ended_at,
        duration_seconds=call.duration_seconds,
        summary_available=_summary_available(db, "MANAGEMENT", call.id),
    )


def employee_created(call: EmployeeCustomerCall) -> CallCreatedOut:
    return CallCreatedOut(
        call_id=call.id,
        call_type="EMPLOYEE_CUSTOMER",
        status=call.status,
        employee_id=call.employee_id,
        customer_id=call.customer_id,
        branch_id=call.branch_id,
        call_reason=call.call_reason,
        provider_call_id=call.provider_call_id,
        recording_reference=call.recording_reference,
        failure_reason=call.failure_reason,
        started_at=call.started_at,
    )


def employee_detail(db: Session, call: EmployeeCustomerCall) -> CallDetailOut:
    employee = db.get(Employee, call.employee_id)
    customer = db.get(Customer, call.customer_id)
    base = employee_created(call).model_dump()
    return CallDetailOut(
        **base,
        employee_name=employee.name if employee else None,
        customer_name=customer.name if customer else None,
        call_outcome=call.outcome,
        connected_at=call.connected_at,
        ended_at=call.ended_at,
        duration_seconds=call.duration_seconds,
        summary_available=_summary_available(db, "EMPLOYEE_CUSTOMER", call.id),
    )


def status_out(call: ManagementCall | EmployeeCustomerCall) -> CallStatusOut:
    return CallStatusOut(
        call_id=call.id,
        status=call.status,
        call_outcome=call.outcome,
        provider_call_id=call.provider_call_id,
        started_at=call.started_at,
        connected_at=call.connected_at,
        ended_at=call.ended_at,
        duration_seconds=call.duration_seconds,
        failure_reason=call.failure_reason,
        recording_reference=call.recording_reference,
    )


def end_out(call, provider_terminated: bool, provider_status: str) -> CallEndOut:
    return CallEndOut(
        call_id=call.id,
        status=call.status,
        provider_terminated=provider_terminated,
        provider_status=provider_status,
        duration_seconds=call.duration_seconds,
        ended_at=call.ended_at,
    )


def transcript_out(call_id: str, transcript) -> TranscriptOut:
    return TranscriptOut(
        call_id=call_id,
        call_type=transcript.call_type,
        language=transcript.language,
        processing_status=transcript.processing_status,
        consent_recorded=transcript.consent_recorded,
        segments=[] if transcript.redacted else transcript.segments,
    )


def customer_summary_out(call_id: str, summary: CallSummary) -> CustomerSummaryOut:
    return CustomerSummaryOut(
        call_id=call_id,
        call_type="EMPLOYEE_CUSTOMER",
        summary_status=summary.status,
        call_outcome=summary.call_outcome,
        summary=summary.summary_text,
        customer_response=summary.counterparty_response,
        delay_reason=summary.delay_reason,
        promised_amount=_money(summary.promised_amount),
        promised_date=summary.promised_date,
        customer_concerns=summary.concerns,
        next_action=summary.next_action,
        follow_up_date=summary.follow_up_date,
        error_message=summary.error_message,
    )


def management_summary_out(call_id: str, summary: CallSummary) -> ManagementSummaryOut:
    return ManagementSummaryOut(
        call_id=call_id,
        call_type="MANAGEMENT",
        summary_status=summary.status,
        call_outcome=summary.call_outcome,
        summary=summary.summary_text,
        employee_response=summary.counterparty_response,
        next_action=summary.next_action,
        follow_up_date=summary.follow_up_date,
        error_message=summary.error_message,
    )


def follow_up_out(row: FollowUp) -> FollowUpOut:
    return FollowUpOut(
        follow_up_id=row.id,
        customer_id=row.customer_id,
        call_id=row.employee_call_id,
        assigned_employee_id=row.assigned_employee_id,
        branch_id=row.branch_id,
        promised_amount=_money(row.promised_amount),
        follow_up_date=row.follow_up_date,
        status=row.status,
        notes=row.notes,
    )


def touch(entity) -> None:
    entity.updated_at = datetime.now(timezone.utc)
