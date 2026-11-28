from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import authorize_integration, get_db, get_principal, get_telephony
from pydantic import ValidationError

from app.api.serializers import customer_summary_out, management_summary_out, transcript_out
from app.core.config import settings
from app.core.errors import APIError
from app.core.security import assert_fresh_timestamp
from app.models import CallTranscript, Employee, Principal
from app.schemas import (
    CustomerSummaryOut,
    ManagementSummaryOut,
    ProviderEvent,
    ProviderEventOut,
    TranscriptCreate,
    TranscriptOut,
)
from app.services.access import can_read_employee_call, require_management_call
from app.services.audit import write_audit
from app.services.call_flow import apply_status, find_call_by_provider, locate_call
from app.services.ids import new_id
from app.services.summary_jobs import queue_summary, run_summary_job, summary_for_call, transcript_for_call
from app.services.telephony import MockTelephonyProvider

router = APIRouter(tags=["Conversation records"])

_MANAGEMENT_SPEAKERS = {"CHAIRMAN", "EMPLOYEE"}
_CUSTOMER_SPEAKERS = {"EMPLOYEE", "CUSTOMER"}


def _segments(body: TranscriptCreate) -> list[dict]:
    return [
        {"speaker": segment.speaker, "text": segment.text, "spoken_at": segment.spoken_at.isoformat()}
        for segment in body.segments
    ]


@router.post("/integrations/telephony/events", response_model=ProviderEventOut)
async def telephony_event(
    request: Request,
    db: Session = Depends(get_db),
    telephony: MockTelephonyProvider = Depends(get_telephony),
) -> ProviderEventOut:
    raw = await request.body()
    authorize_integration(request, raw)
    try:
        payload = ProviderEvent.model_validate_json(raw)
    except ValidationError as exc:
        raise APIError(422, "VALIDATION_ERROR", "Request validation failed", {"errors": exc.errors()}) from exc
    assert_fresh_timestamp(payload.event_time)
    call_type, call = find_call_by_provider(db, payload.provider_call_id)
    if call is None:
        raise APIError(404, "UNKNOWN_PROVIDER_CALL", "No call is linked to this provider session")
    result = telephony.apply_event(
        payload.provider_call_id,
        payload.status.value,
        duration_seconds=payload.duration_seconds,
        failure_reason=payload.failure_reason,
    )
    apply_status(
        call,
        result.status,
        duration_seconds=result.duration_seconds,
        failure_reason=result.failure_reason,
        recording_available=result.recording_available,
    )
    write_audit(
        db,
        None,
        "PROVIDER_STATUS_ACCEPTED",
        call_type.lower(),
        call.id,
        {"status": call.status},
        actor_id="telephony",
        actor_role="SERVICE",
    )
    db.commit()
    return ProviderEventOut(provider_call_id=payload.provider_call_id, call_id=call.id, call_type=call_type, status=call.status)


@router.post("/calls/{call_id}/transcript", response_model=TranscriptOut, status_code=201)
async def submit_transcript(
    call_id: str,
    request: Request,
    db: Session = Depends(get_db),
) -> TranscriptOut:
    raw = await request.body()
    authorize_integration(request, raw)
    try:
        body = TranscriptCreate.model_validate_json(raw)
    except ValidationError as exc:
        raise APIError(422, "VALIDATION_ERROR", "Request validation failed", {"errors": exc.errors()}) from exc
    assert_fresh_timestamp(body.submitted_at)
    if settings.recording_consent_required and not body.consent_recorded:
        raise APIError(422, "CONSENT_REQUIRED", "A transcript cannot be stored without recorded consent")
    call_type, call = locate_call(db, call_id)
    allowed = _MANAGEMENT_SPEAKERS if call_type == "MANAGEMENT" else _CUSTOMER_SPEAKERS
    if any(segment.speaker not in allowed for segment in body.segments):
        raise APIError(422, "INVALID_SPEAKER", "Transcript speakers do not match this call type")
    existing = transcript_for_call(db, call_type, call.id)
    if existing is not None:
        raise APIError(409, "TRANSCRIPT_EXISTS", "A transcript is already stored for this call")
    transcript = CallTranscript(
        id=new_id("TR"),
        call_type=call_type,
        management_call_id=call.id if call_type == "MANAGEMENT" else None,
        employee_call_id=call.id if call_type == "EMPLOYEE_CUSTOMER" else None,
        language=body.language,
        processing_status="READY",
        consent_recorded=body.consent_recorded,
        redacted=False,
        segments=_segments(body),
        created_at=datetime.now(timezone.utc),
    )
    call.consent_recorded = body.consent_recorded
    db.add(transcript)
    write_audit(
        db,
        None,
        "TRANSCRIPT_STORED",
        call_type.lower(),
        call.id,
        {"language": body.language, "segments": len(body.segments)},
        actor_id="integration",
        actor_role="SERVICE",
    )
    db.commit()
    return transcript_out(call.id, transcript)


@router.get("/calls/{call_id}/transcript", response_model=TranscriptOut)
def get_transcript(
    call_id: str,
    db: Session = Depends(get_db),
    principal: Principal = Depends(get_principal),
) -> TranscriptOut:
    call_type, call = locate_call(db, call_id)
    _authorize_transcript(db, principal, call_type, call)
    transcript = transcript_for_call(db, call_type, call.id)
    if transcript is None:
        raise APIError(404, "TRANSCRIPT_NOT_FOUND", "Transcript was not found")
    write_audit(db, principal, "TRANSCRIPT_READ", call_type.lower(), call.id, {})
    db.commit()
    return transcript_out(call.id, transcript)


def _authorize_transcript(db: Session, principal: Principal, call_type: str, call) -> None:
    if principal.principal_type == "CHAIRMAN":
        if call_type != "MANAGEMENT" or call.chairman_id != principal.id:
            raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
        return
    if principal.principal_type == "EMPLOYEE" and principal.employee_id:
        if call_type != "EMPLOYEE_CUSTOMER" or call.employee_id != principal.employee_id:
            raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
        return
    raise APIError(404, "CALL_NOT_FOUND", "Call was not found")


def _authorize_summary(db: Session, principal: Principal, call_type: str, call) -> None:
    if call_type == "MANAGEMENT":
        if principal.principal_type != "CHAIRMAN" or call.chairman_id != principal.id:
            raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
        if not call.summary_enabled:
            raise APIError(409, "SUMMARY_DISABLED", "Management conversation summaries are disabled for this call")
        return
    if principal.principal_type != "EMPLOYEE" or not principal.employee_id:
        raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
    employee = db.get(Employee, principal.employee_id)
    if employee is None or not can_read_employee_call(employee, call):
        raise APIError(404, "CALL_NOT_FOUND", "Call was not found")


@router.post("/calls/{call_id}/summary/generate", response_model=CustomerSummaryOut | ManagementSummaryOut)
def generate_summary(
    call_id: str,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    principal: Principal = Depends(get_principal),
) -> CustomerSummaryOut | ManagementSummaryOut:
    call_type, call = locate_call(db, call_id)
    _authorize_summary(db, principal, call_type, call)
    if call_type == "MANAGEMENT":
        require_management_call(db, principal.id, call_id)
    summary, should_run = queue_summary(db, call_type, call)
    write_audit(db, principal, "SUMMARY_REQUESTED", call_type.lower(), call.id, {"summary_status": summary.status})
    db.commit()
    if should_run:
        background.add_task(run_summary_job, call_type, call.id)
    if call_type == "MANAGEMENT":
        return management_summary_out(call.id, summary)
    return customer_summary_out(call.id, summary)


@router.get("/calls/{call_id}/summary", response_model=CustomerSummaryOut | ManagementSummaryOut)
def get_summary(
    call_id: str,
    db: Session = Depends(get_db),
    principal: Principal = Depends(get_principal),
) -> CustomerSummaryOut | ManagementSummaryOut:
    call_type, call = locate_call(db, call_id)
    _authorize_summary(db, principal, call_type, call)
    summary = summary_for_call(db, call_type, call.id)
    if summary is None:
        raise APIError(404, "SUMMARY_NOT_FOUND", "Summary has not been requested")
    if call_type == "MANAGEMENT":
        return management_summary_out(call.id, summary)
    return customer_summary_out(call.id, summary)

