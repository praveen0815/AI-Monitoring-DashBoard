"""Conservative conversation extraction.

Amounts, dates, and delay reasons are filled only when the transcript text
supports them. Missing facts stay null.
"""

import re
from datetime import date
from decimal import Decimal

COMMITMENT = re.compile(
    r"\b(will pay|i will|i'll|shall|promise|promised|commit|committed|arrange|arranged)\b",
    re.IGNORECASE,
)
AMOUNT = re.compile(r"(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)", re.IGNORECASE)
ISO_DATE = re.compile(r"\b(20\d{2}-\d{2}-\d{2})\b")
FOLLOW_UP = re.compile(r"follow[\s-]?up", re.IGNORECASE)
ACKNOWLEDGEMENT = re.compile(r"\b(yes|yeah|okay|ok|aware|understand|understood|noted)\b", re.IGNORECASE)
DELAYS = (
    (re.compile(r"salary (?:was |is |got )?delayed", re.IGNORECASE), "Salary was delayed"),
    (re.compile(r"salary (?:has )?not (?:been )?credited", re.IGNORECASE), "Salary was not credited"),
    (re.compile(r"medical (?:emergency|expenses?)", re.IGNORECASE), "Medical expense"),
    (re.compile(r"job loss|lost (?:my )?job", re.IGNORECASE), "Job loss"),
)


def _speaker_text(segments: list[dict], speaker: str) -> str:
    return " ".join(segment["text"].strip() for segment in segments if segment.get("speaker") == speaker).strip()


def _iso_date(text: str) -> date | None:
    match = ISO_DATE.search(text)
    if not match:
        return None
    try:
        return date.fromisoformat(match.group(1))
    except ValueError:
        return None


def _amount(text: str) -> Decimal | None:
    match = AMOUNT.search(text)
    if not match:
        return None
    try:
        return Decimal(match.group(1).replace(",", ""))
    except Exception:
        return None


def _follow_up_date(text: str) -> date | None:
    match = FOLLOW_UP.search(text)
    if not match:
        return None
    return _iso_date(text[match.end() : match.end() + 48])


def _delay_reason(text: str) -> str | None:
    for pattern, label in DELAYS:
        if pattern.search(text):
            return label
    return None


def extract_customer_summary(segments: list[dict]) -> dict:
    customer_text = _speaker_text(segments, "CUSTOMER")
    full_text = " ".join(segment["text"] for segment in segments)
    delay_reason = _delay_reason(customer_text)
    committed = COMMITMENT.search(customer_text) is not None
    promised_amount = _amount(customer_text) if committed else None
    promised_date = _iso_date(customer_text) if committed else None
    follow_up_date = _follow_up_date(full_text)
    if committed and (promised_amount is not None or promised_date is not None):
        outcome = "PAYMENT_PROMISED"
    elif ACKNOWLEDGEMENT.search(customer_text):
        outcome = "ACKNOWLEDGED"
    else:
        outcome = "NO_COMMITMENT"

    parts: list[str] = []
    if delay_reason:
        parts.append(f"Customer explained that {delay_reason[0].lower() + delay_reason[1:]}.")
    if promised_amount is not None and promised_date is not None:
        parts.append(f"Customer committed to pay {promised_amount} by {promised_date.isoformat()}.")
    elif promised_date is not None:
        parts.append(f"Customer committed to pay by {promised_date.isoformat()}.")
    elif promised_amount is not None:
        parts.append(f"Customer committed to pay {promised_amount}.")
    if not parts:
        parts.append(customer_text[:400] if customer_text else "No customer statements were captured.")

    next_action = None
    if outcome == "PAYMENT_PROMISED":
        next_action = "Follow up if payment is not received"
    elif follow_up_date is not None:
        next_action = "Follow up on the agreed date"

    return {
        "call_outcome": outcome,
        "summary": " ".join(parts),
        "counterparty_response": customer_text[:500] or None,
        "delay_reason": delay_reason,
        "promised_amount": promised_amount,
        "promised_date": promised_date,
        "concerns": delay_reason,
        "next_action": next_action,
        "follow_up_date": follow_up_date,
    }


def extract_management_summary(segments: list[dict]) -> dict:
    employee_text = _speaker_text(segments, "EMPLOYEE")
    full_text = " ".join(segment["text"].strip() for segment in segments if segment.get("text")).strip()
    follow_up_date = _follow_up_date(full_text)
    outcome = "DISCUSSION_HELD" if full_text else "NO_CLEAR_OUTCOME"
    next_action = "Follow up on the agreed date" if follow_up_date else None
    return {
        "call_outcome": outcome,
        "summary": full_text[:600] or None,
        "counterparty_response": employee_text[:500] or None,
        "delay_reason": None,
        "promised_amount": None,
        "promised_date": None,
        "concerns": None,
        "next_action": next_action,
        "follow_up_date": follow_up_date,
    }
