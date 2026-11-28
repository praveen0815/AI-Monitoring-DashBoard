"""Directory and calling records.

Management-to-employee calls and employee-to-customer calls are stored in
separate tables so customer collection data cannot be read through the
management call path.
"""

from datetime import date, datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Branch(Base):
    __tablename__ = "branches"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    city: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(32), default="ACTIVE")


class Employee(Base):
    __tablename__ = "employees"
    __table_args__ = (Index("ix_employees_branch_role_status", "branch_id", "role", "status"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), index=True)
    role: Mapped[str] = mapped_column(String(32), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    phone_e164: Mapped[str] = mapped_column(String(20))
    email: Mapped[str] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(32), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Principal(Base):
    __tablename__ = "principals"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    principal_type: Mapped[str] = mapped_column(String(32), index=True)
    name: Mapped[str] = mapped_column(String(120))
    employee_id: Mapped[str | None] = mapped_column(ForeignKey("employees.id"), unique=True, nullable=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Customer(Base):
    __tablename__ = "customers"
    __table_args__ = (Index("ix_customers_branch_status", "branch_id", "status"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), index=True)
    phone_e164: Mapped[str] = mapped_column(String(20))
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    assigned_employee_id: Mapped[str | None] = mapped_column(ForeignKey("employees.id"), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(32), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Loan(Base):
    __tablename__ = "loans"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    product: Mapped[str] = mapped_column(String(80))
    emi_amount: Mapped[float] = mapped_column(Numeric(12, 2))
    due_date: Mapped[date] = mapped_column(Date)
    outstanding: Mapped[float] = mapped_column(Numeric(14, 2))


class CustomerAccessGrant(Base):
    __tablename__ = "customer_access_grants"
    __table_args__ = (UniqueConstraint("customer_id", "employee_id", name="uq_customer_employee_grant"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    granted_by: Mapped[str] = mapped_column(String(32))
    reason: Mapped[str] = mapped_column(String(240))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ManagementCall(Base):
    __tablename__ = "management_calls"
    __table_args__ = (
        Index("ix_management_calls_employee_created", "employee_id", "created_at"),
        Index("ix_management_calls_branch_status", "branch_id", "status"),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    chairman_id: Mapped[str] = mapped_column(ForeignKey("principals.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    call_reason: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(32), index=True)
    outcome: Mapped[str | None] = mapped_column(String(64), nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(String(240), nullable=True)
    provider_call_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    recording_reference: Mapped[str | None] = mapped_column(String(180), nullable=True)
    summary_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_recorded: Mapped[bool] = mapped_column(Boolean, default=False)
    idempotency_key: Mapped[str | None] = mapped_column(String(120), nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    connected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class EmployeeCustomerCall(Base):
    __tablename__ = "employee_customer_calls"
    __table_args__ = (
        Index("ix_employee_calls_employee_created", "employee_id", "created_at"),
        Index("ix_employee_calls_customer_status", "customer_id", "status"),
        Index("ix_employee_calls_branch_created", "branch_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    loan_id: Mapped[str | None] = mapped_column(ForeignKey("loans.id"), nullable=True)
    call_reason: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(32), index=True)
    outcome: Mapped[str | None] = mapped_column(String(64), nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(String(240), nullable=True)
    provider_call_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    recording_reference: Mapped[str | None] = mapped_column(String(180), nullable=True)
    consent_recorded: Mapped[bool] = mapped_column(Boolean, default=False)
    idempotency_key: Mapped[str | None] = mapped_column(String(120), nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    connected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class CallTranscript(Base):
    __tablename__ = "call_transcripts"
    __table_args__ = (
        CheckConstraint(
            "(management_call_id IS NOT NULL AND employee_call_id IS NULL) OR "
            "(management_call_id IS NULL AND employee_call_id IS NOT NULL)",
            name="ck_transcript_one_call",
        ),
        Index("ix_transcripts_type_created", "call_type", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    call_type: Mapped[str] = mapped_column(String(32), index=True)
    management_call_id: Mapped[str | None] = mapped_column(ForeignKey("management_calls.id"), unique=True, nullable=True)
    employee_call_id: Mapped[str | None] = mapped_column(
        ForeignKey("employee_customer_calls.id"), unique=True, nullable=True
    )
    language: Mapped[str] = mapped_column(String(12))
    processing_status: Mapped[str] = mapped_column(String(32))
    consent_recorded: Mapped[bool] = mapped_column(Boolean, default=False)
    redacted: Mapped[bool] = mapped_column(Boolean, default=False)
    segments: Mapped[list] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class CallSummary(Base):
    __tablename__ = "call_summaries"
    __table_args__ = (
        CheckConstraint(
            "(management_call_id IS NOT NULL AND employee_call_id IS NULL) OR "
            "(management_call_id IS NULL AND employee_call_id IS NOT NULL)",
            name="ck_summary_one_call",
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    call_type: Mapped[str] = mapped_column(String(32), index=True)
    management_call_id: Mapped[str | None] = mapped_column(ForeignKey("management_calls.id"), unique=True, nullable=True)
    employee_call_id: Mapped[str | None] = mapped_column(
        ForeignKey("employee_customer_calls.id"), unique=True, nullable=True
    )
    status: Mapped[str] = mapped_column(String(32), index=True)
    call_outcome: Mapped[str | None] = mapped_column(String(64), nullable=True)
    summary_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    counterparty_response: Mapped[str | None] = mapped_column(Text, nullable=True)
    delay_reason: Mapped[str | None] = mapped_column(String(240), nullable=True)
    promised_amount: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    promised_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    concerns: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_action: Mapped[str | None] = mapped_column(Text, nullable=True)
    follow_up_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    error_message: Mapped[str | None] = mapped_column(String(240), nullable=True)
    redacted: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class FollowUp(Base):
    __tablename__ = "follow_ups"
    __table_args__ = (Index("ix_follow_ups_assignee_date", "assigned_employee_id", "follow_up_date"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    employee_call_id: Mapped[str | None] = mapped_column(ForeignKey("employee_customer_calls.id"), nullable=True, index=True)
    assigned_employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    promised_amount: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    follow_up_date: Mapped[date] = mapped_column(Date, index=True)
    status: Mapped[str] = mapped_column(String(32), index=True, default="OPEN")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_actor_created", "actor_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    actor_id: Mapped[str] = mapped_column(String(32), index=True)
    actor_role: Mapped[str] = mapped_column(String(32))
    action: Mapped[str] = mapped_column(String(64), index=True)
    resource_type: Mapped[str] = mapped_column(String(64))
    resource_id: Mapped[str] = mapped_column(String(64), index=True)
    details: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class IdempotencyRecord(Base):
    __tablename__ = "idempotency_records"
    __table_args__ = (UniqueConstraint("actor_id", "idempotency_key", name="uq_actor_idempotency_key"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    actor_id: Mapped[str] = mapped_column(String(32), index=True)
    idempotency_key: Mapped[str] = mapped_column(String(120))
    request_hash: Mapped[str] = mapped_column(String(64))
    status_code: Mapped[int] = mapped_column(Integer)
    response_body: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
