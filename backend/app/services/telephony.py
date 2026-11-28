"""Telephony boundary.

This repository does not integrate a carrier. The mock provider records call
state locally and never dials a phone number. A future carrier adapter must
implement the same methods and be selected only after its contract is verified.
"""

from dataclasses import dataclass

from app.core.errors import APIError

TERMINAL_STATUSES = {"COMPLETED", "FAILED", "NO_ANSWER", "CANCELLED"}
ACTIVE_STATUSES = {"INITIATING", "RINGING", "CONNECTED"}
ALLOWED_TRANSITIONS = {
    "INITIATING": {"RINGING", "CONNECTED", "FAILED", "NO_ANSWER", "CANCELLED"},
    "RINGING": {"CONNECTED", "FAILED", "NO_ANSWER", "CANCELLED"},
    "CONNECTED": {"COMPLETED", "FAILED", "CANCELLED"},
}


def assert_transition(current: str, new_status: str) -> None:
    if current == new_status:
        return
    if current in TERMINAL_STATUSES or new_status not in ALLOWED_TRANSITIONS.get(current, set()):
        raise APIError(
            409,
            "ILLEGAL_STATUS_TRANSITION",
            f"Cannot move a call from {current} to {new_status}",
            {"current_status": current, "requested_status": new_status},
        )


@dataclass
class ProviderResult:
    provider_call_id: str | None
    status: str
    terminated: bool
    duration_seconds: int | None = None
    failure_reason: str | None = None
    recording_available: bool = False


class MockTelephonyProvider:
    """In-memory provider used in development and automated tests."""

    def __init__(self) -> None:
        self._sessions: dict[str, dict] = {}
        self.fail_next_initiation = False
        self.reject_termination = False

    def initiate(self, *, internal_call_id: str, destination_e164: str) -> ProviderResult:
        if self.fail_next_initiation:
            self.fail_next_initiation = False
            return ProviderResult(
                provider_call_id=None,
                status="FAILED",
                terminated=True,
                failure_reason="provider_rejected",
            )
        if not destination_e164.startswith("+"):
            return ProviderResult(
                provider_call_id=None,
                status="FAILED",
                terminated=True,
                failure_reason="invalid_destination",
            )
        provider_call_id = f"mock-{internal_call_id}"
        self._sessions[provider_call_id] = {
            "status": "INITIATING",
            "duration_seconds": 0,
            "recording_available": False,
            "failure_reason": None,
        }
        return ProviderResult(provider_call_id=provider_call_id, status="INITIATING", terminated=False)

    def get_status(self, provider_call_id: str) -> ProviderResult:
        session = self._sessions.get(provider_call_id)
        if session is None:
            raise APIError(404, "UNKNOWN_PROVIDER_CALL", "The telephony provider has no session for this call")
        return self._result(provider_call_id, session, terminated=session["status"] in TERMINAL_STATUSES)

    def apply_event(
        self,
        provider_call_id: str,
        status: str,
        duration_seconds: int | None = None,
        failure_reason: str | None = None,
    ) -> ProviderResult:
        session = self._sessions.get(provider_call_id)
        if session is None:
            raise APIError(404, "UNKNOWN_PROVIDER_CALL", "The telephony provider has no session for this call")
        assert_transition(session["status"], status)
        if session["status"] != status:
            session["status"] = status
            if duration_seconds is not None:
                session["duration_seconds"] = duration_seconds
            if status == "COMPLETED":
                session["recording_available"] = True
                if not session["duration_seconds"]:
                    session["duration_seconds"] = duration_seconds or 1
            if status == "FAILED":
                session["failure_reason"] = failure_reason or "provider_failed"
        return self._result(provider_call_id, session, terminated=session["status"] in TERMINAL_STATUSES)

    def end_call(self, provider_call_id: str) -> ProviderResult:
        session = self._sessions.get(provider_call_id)
        if session is None:
            raise APIError(409, "CALL_NOT_TERMINABLE", "The provider has no live session to terminate")
        if self.reject_termination and session["status"] not in TERMINAL_STATUSES:
            return self._result(provider_call_id, session, terminated=False)
        current = session["status"]
        if current in TERMINAL_STATUSES:
            return self._result(provider_call_id, session, terminated=True)
        if current == "CONNECTED":
            session["status"] = "COMPLETED"
            session["recording_available"] = True
            session["duration_seconds"] = max(int(session["duration_seconds"] or 0), 1)
        elif current in {"INITIATING", "RINGING"}:
            session["status"] = "CANCELLED"
        else:
            return self._result(provider_call_id, session, terminated=False)
        return self._result(provider_call_id, session, terminated=True)

    def _result(self, provider_call_id: str, session: dict, terminated: bool) -> ProviderResult:
        return ProviderResult(
            provider_call_id=provider_call_id,
            status=session["status"],
            terminated=terminated,
            duration_seconds=session["duration_seconds"],
            failure_reason=session["failure_reason"],
            recording_available=session["recording_available"],
        )


def build_telephony(provider_name: str) -> MockTelephonyProvider:
    if provider_name == "mock":
        return MockTelephonyProvider()
    raise RuntimeError(
        f"Telephony provider '{provider_name}' is not available. "
        "This project has no carrier integration; set CALLING_PROVIDER=mock."
    )
