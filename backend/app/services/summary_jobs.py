from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import as_utc
from app.models import CallSummary, CallTranscript, EmployeeCustomerCall, FollowUp
from app.services.audit import write_audit
from app.services.ids import new_id
from app.services.summary import extract_customer_summary, extract_management_summary


def summary_for_call(db: Session, call_type: str, call_id: str) -> CallSummary | None:
    if call_type == "MANAGEMENT":
        return db.scalar(select(CallSummary).where(CallSummary.management_call_id == call_id))
    return db.scalar(select(CallSummary).where(CallSummary.employee_call_id == call_id))


def transcript_for_call(db: Session, call_type: str, call_id: str) -> CallTranscript | None:
    if call_type == "MANAGEMENT":
        return db.scalar(select(CallTranscript).where(CallTranscript.management_call_id == call_id))
    return db.scalar(select(CallTranscript).where(CallTranscript.employee_call_id == call_id))


def queue_summary(db: Session, call_type: str, call) -> tuple[CallSummary, bool]:
    existing = summary_for_call(db, call_type, call.id)
    if existing and existing.status == "PROCESSING":
        return existing, False
    if existing and existing.status == "COMPLETED":
        return existing, False
    if existing and existing.status == "FAILED":
        existing.status = "PROCESSING"
        existing.error_message = None
        existing.completed_at = None
        existing.redacted = False
        return existing, True
    summary = CallSummary(
        id=new_id("SUM"),
        call_type=call_type,
        management_call_id=call.id if call_type == "MANAGEMENT" else None,
        employee_call_id=call.id if call_type == "EMPLOYEE_CUSTOMER" else None,
        status="PROCESSING",
        created_at=datetime.now(timezone.utc),
    )
    db.add(summary)
    return summary, True


def complete_summary(db: Session, call_type: str, call_id: str) -> None:
    summary = summary_for_call(db, call_type, call_id)
    if summary is None or summary.status == "COMPLETED":
        return
    transcript = transcript_for_call(db, call_type, call_id)
    now = datetime.now(timezone.utc)
    if transcript is None or transcript.redacted or not transcript.segments:
        summary.status = "FAILED"
        summary.error_message = "Transcript is not available"
        summary.completed_at = now
        return
    extracted = (
        extract_management_summary(transcript.segments)
        if call_type == "MANAGEMENT"
        else extract_customer_summary(transcript.segments)
    )
    summary.call_outcome = extracted["call_outcome"]
    summary.summary_text = extracted["summary"]
    summary.counterparty_response = extracted["counterparty_response"]
    summary.next_action = extracted["next_action"]
    summary.follow_up_date = extracted["follow_up_date"]
    summary.completed_at = now
    summary.error_message = None
    if call_type == "MANAGEMENT":
        summary.delay_reason = None
        summary.promised_amount = None
        summary.promised_date = None
        summary.concerns = None
    else:
        summary.delay_reason = extracted["delay_reason"]
        summary.promised_amount = extracted["promised_amount"]
        summary.promised_date = extracted["promised_date"]
        summary.concerns = extracted["concerns"]
        _create_follow_up(db, call_id, extracted)
    summary.status = "COMPLETED"


def _create_follow_up(db: Session, call_id: str, extracted: dict) -> None:
    if extracted["follow_up_date"] is None:
        return
    existing = db.scalar(select(FollowUp).where(FollowUp.employee_call_id == call_id))
    if existing is not None:
        return
    call = db.get(EmployeeCustomerCall, call_id)
    if call is None:
        return
    db.add(
        FollowUp(
            id=new_id("FU"),
            customer_id=call.customer_id,
            employee_call_id=call.id,
            assigned_employee_id=call.employee_id,
            branch_id=call.branch_id,
            promised_amount=extracted["promised_amount"],
            follow_up_date=extracted["follow_up_date"],
            status="OPEN",
            notes=extracted["summary"],
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
    )


def run_summary_job(call_type: str, call_id: str) -> None:
    from app.core.database import SessionLocal

    db = SessionLocal()
    try:
        complete_summary(db, call_type, call_id)
        db.commit()
    except Exception:
        db.rollback()
        failed = SessionLocal()
        try:
            summary = summary_for_call(failed, call_type, call_id)
            if summary is not None and summary.status != "COMPLETED":
                summary.status = "FAILED"
                summary.error_message = "Summary generation failed"
                summary.completed_at = datetime.now(timezone.utc)
                failed.commit()
        finally:
            failed.close()
    finally:
        db.close()


def apply_retention(db: Session, *, retention_days: int, now: datetime | None = None) -> int:
    cutoff = (now or datetime.now(timezone.utc)) - timedelta(days=retention_days)
    changed = 0
    transcripts = db.scalars(select(CallTranscript).where(CallTranscript.redacted.is_(False))).all()
    for transcript in transcripts:
        if as_utc(transcript.created_at) >= cutoff:
            continue
        transcript.segments = []
        transcript.redacted = True
        transcript.processing_status = "REDACTED"
        changed += 1
    summaries = db.scalars(select(CallSummary).where(CallSummary.redacted.is_(False))).all()
    for summary in summaries:
        anchor = summary.completed_at or summary.created_at
        if as_utc(anchor) >= cutoff:
            continue
        summary.summary_text = None
        summary.counterparty_response = None
        summary.delay_reason = None
        summary.concerns = None
        summary.next_action = None
        summary.redacted = True
        changed += 1
    follow_notes = db.scalars(select(FollowUp).where(FollowUp.notes.is_not(None))).all()
    for follow_up in follow_notes:
        if as_utc(follow_up.created_at) >= cutoff:
            continue
        follow_up.notes = None
        changed += 1
    if changed:
        write_audit(
            db,
            None,
            "RETENTION_REDACTED",
            "calling_records",
            "retention",
            {"redacted_records": changed, "retention_days": retention_days},
        )
    return changed
