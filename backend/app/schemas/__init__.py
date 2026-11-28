from datetime import date, datetime
from enum import Enum
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field


class CallStatus(str, Enum):
    INITIATING = "INITIATING"
    RINGING = "RINGING"
    CONNECTED = "CONNECTED"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    NO_ANSWER = "NO_ANSWER"
    CANCELLED = "CANCELLED"


class ManagementCallReason(str, Enum):
    PERFORMANCE_DISCUSSION = "PERFORMANCE_DISCUSSION"
    COACHING = "COACHING"
    OPERATIONAL_REVIEW = "OPERATIONAL_REVIEW"


class EmployeeCallReason(str, Enum):
    EMI_COLLECTION = "EMI_COLLECTION"
    FOLLOW_UP = "FOLLOW_UP"
    PAYMENT_REMINDER = "PAYMENT_REMINDER"


class FollowUpStatus(str, Enum):
    OPEN = "OPEN"
    COMPLETED = "COMPLETED"
    RESCHEDULED = "RESCHEDULED"
    CANCELLED = "CANCELLED"


T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int


class BranchRef(BaseModel):
    branch_id: str
    branch_name: str
    city: str


class EmployeeOut(BaseModel):
    employee_id: str
    employee_name: str
    role: str
    branch: BranchRef
    phone_number: str | None = None
    employment_status: str


class EmployeeProfileOut(BaseModel):
    employee_id: str
    employee_name: str
    role: str
    branch_id: str
    branch_name: str
    employment_status: str
    assigned_customer_access: str


class PermissionsOut(BaseModel):
    employee_id: str
    role: str
    permissions: list[str]


class CustomerOut(BaseModel):
    customer_id: str
    customer_name: str
    branch: BranchRef
    assigned_employee_id: str | None
    status: str
    phone_masked: str
    overdue: bool


class LoanOut(BaseModel):
    loan_id: str
    customer_id: str
    product: str
    emi_amount: float
    due_date: date
    outstanding: float


class ManagementCallCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    employee_id: str = Field(min_length=1, max_length=32)
    call_reason: ManagementCallReason


class EmployeeCallCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_id: str = Field(min_length=1, max_length=32)
    call_reason: EmployeeCallReason


class CallCreatedOut(BaseModel):
    call_id: str
    call_type: Literal["MANAGEMENT", "EMPLOYEE_CUSTOMER"]
    status: str
    employee_id: str
    customer_id: str | None = None
    branch_id: str
    call_reason: str
    provider_call_id: str | None = None
    recording_reference: str | None = None
    failure_reason: str | None = None
    started_at: datetime
    summary_enabled: bool | None = None


class CallDetailOut(CallCreatedOut):
    chairman_id: str | None = None
    customer_name: str | None = None
    employee_name: str | None = None
    call_outcome: str | None = None
    connected_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: int | None = None
    summary_available: bool = False


class CallStatusOut(BaseModel):
    call_id: str
    status: str
    call_outcome: str | None = None
    provider_call_id: str | None = None
    started_at: datetime
    connected_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: int | None = None
    failure_reason: str | None = None
    recording_reference: str | None = None


class CallEndOut(BaseModel):
    call_id: str
    status: str
    provider_terminated: bool
    provider_status: str
    duration_seconds: int | None = None
    ended_at: datetime | None = None


class TranscriptSegmentIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    speaker: Literal["CUSTOMER", "EMPLOYEE", "CHAIRMAN"]
    text: str = Field(min_length=1, max_length=4000)
    spoken_at: datetime


class TranscriptCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language: str = Field(min_length=2, max_length=12)
    consent_recorded: bool
    submitted_at: datetime
    segments: list[TranscriptSegmentIn] = Field(min_length=1, max_length=200)


class TranscriptOut(BaseModel):
    call_id: str
    call_type: str
    language: str
    processing_status: str
    consent_recorded: bool
    segments: list[dict]


class ProviderEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider_call_id: str
    status: CallStatus
    duration_seconds: int | None = Field(default=None, ge=0)
    failure_reason: str | None = Field(default=None, max_length=240)
    event_time: datetime


class ProviderEventOut(BaseModel):
    provider_call_id: str
    call_id: str
    call_type: str
    status: str


class CustomerSummaryOut(BaseModel):
    call_id: str
    call_type: Literal["EMPLOYEE_CUSTOMER"]
    summary_status: str
    call_outcome: str | None = None
    summary: str | None = None
    customer_response: str | None = None
    delay_reason: str | None = None
    promised_amount: float | None = None
    promised_date: date | None = None
    customer_concerns: str | None = None
    next_action: str | None = None
    follow_up_date: date | None = None
    error_message: str | None = None


class ManagementSummaryOut(BaseModel):
    call_id: str
    call_type: Literal["MANAGEMENT"]
    summary_status: str
    call_outcome: str | None = None
    summary: str | None = None
    employee_response: str | None = None
    next_action: str | None = None
    follow_up_date: date | None = None
    error_message: str | None = None


class FollowUpCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_id: str
    call_id: str | None = None
    promised_amount: float | None = Field(default=None, ge=0)
    follow_up_date: date
    notes: str | None = Field(default=None, max_length=2000)


class FollowUpPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: FollowUpStatus | None = None
    follow_up_date: date | None = None
    promised_amount: float | None = Field(default=None, ge=0)
    notes: str | None = Field(default=None, max_length=2000)


class FollowUpOut(BaseModel):
    follow_up_id: str
    customer_id: str
    call_id: str | None
    assigned_employee_id: str
    branch_id: str
    promised_amount: float | None
    follow_up_date: date
    status: str
    notes: str | None
