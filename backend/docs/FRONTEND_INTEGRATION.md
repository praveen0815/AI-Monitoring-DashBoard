# Calling API integration

This document is the frontend contract for the new calling module. The dashboard's existing in-browser call simulation is unchanged. These routes live in a separate FastAPI service.

There is no telephony carrier in this repository. Call placement goes through a mock provider that never dials a number. Live status changes arrive from a signed provider webhook, not from the browser.

## Run locally

```bash
cd backend
py -3 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI: `http://127.0.0.1:8000/openapi.json`
- Health: `GET /api/v1/health`

For a real database, set `DATABASE_URL`, set `AUTO_CREATE_SCHEMA=false`, and run `alembic upgrade head`. Demo data loads only when `SEED_DEMO_DATA=true` (the local default).

Production must override `TOKEN_PEPPER`, `WEBHOOK_SECRET`, and `SERVICE_TOKEN`.

## Authentication

Send `Authorization: Bearer <token>` on every interactive route. The server derives the role from that token. A `role` query parameter is ignored.

Development tokens, enabled only with demo seed data:

| Who | Token |
| --- | --- |
| Chairman | `dev-chr-001` |
| Employee | `dev-` plus the lowercased employee id, for example `dev-emp-1002` for Ananya Gowda |
| Trusted transcript service | `dev-service-token` |

Employee ids in this module match the dashboard directory (`EMP-1001`), and customer ids match the collection book (`CUS-10034`). The sample values `EMP001` and `CUS001` are not seeded.

## Error shape

```json
{
  "error": {
    "code": "CUSTOMER_NOT_FOUND",
    "message": "Customer was not found in your authorized book",
    "details": {}
  }
}
```

Validation errors use code `VALIDATION_ERROR` and put Pydantic details in `details.errors`.

| Code | HTTP | When |
| --- | --- | --- |
| `UNAUTHORIZED` | 401 | Missing or unknown bearer token |
| `WEBHOOK_SIGNATURE_MISSING` | 401 | Integration route without a signature or service token |
| `WEBHOOK_SIGNATURE_INVALID` | 401 | HMAC does not match the raw body |
| `WEBHOOK_TIMESTAMP_EXPIRED` | 401 | `event_time` or `submitted_at` is outside the 5 minute window |
| `IDEMPOTENCY_KEY_REQUIRED` | 400 | Call creation is missing a valid `Idempotency-Key` |
| `MANAGEMENT_ACCESS_DENIED` | 403 | Employee token used on a chairman route |
| `EMPLOYEE_ACCESS_DENIED` | 403 | Chairman token used on an employee route |
| `EMPLOYEE_NOT_ACTIVE` | 403 | On-leave or inactive employee tries to place a customer call |
| `BRANCH_ACCESS_DENIED` | 403 | Branch filter or history filter is outside the caller's branch |
| `CALL_ACCESS_DENIED` | 403 | Caller asks for another employee's calls |
| `INTEGRATION_SOURCE_UNTRUSTED` | 403 | A user token tries to submit a transcript or provider event |
| `VALIDATION_ERROR` | 422 | Unknown fields, bad enums, or a missing body field |
| `INVALID_CALL_TYPE` | 422 | `call_type` does not match that history route |
| `INVALID_FILTER` | 422 | Management history is filtered by customer |
| `INVALID_SPEAKER` | 422 | Transcript speaker does not belong on that call type |
| `CALL_CUSTOMER_MISMATCH` | 422 | Follow-up `call_id` belongs to a different customer |
| `CONSENT_REQUIRED` | 422 | Transcript submitted with `consent_recorded: false` |
| `EMPLOYEE_NOT_FOUND` | 404 | Employee is missing or not a calling role |
| `CUSTOMER_NOT_FOUND` | 404 | Customer is missing or outside the caller's book |
| `CALL_NOT_FOUND` | 404 | Call is missing, or the caller is not allowed to see it |
| `BRANCH_NOT_FOUND` | 404 | Unknown branch filter |
| `FOLLOW_UP_NOT_FOUND` | 404 | Follow-up is missing or assigned to someone else |
| `TRANSCRIPT_NOT_FOUND` | 404 | No transcript stored |
| `SUMMARY_NOT_FOUND` | 404 | Summary has not been requested |
| `UNKNOWN_PROVIDER_CALL` | 404 | Webhook provider id does not match a call |
| `IDEMPOTENCY_CONFLICT` | 409 | Same `Idempotency-Key` reused with a different body |
| `ACTIVE_CALL_EXISTS` | 409 | That employee or customer already has a live call |
| `EMPLOYEE_NOT_CALLABLE` | 409 | Chairman selected an inactive employee |
| `ILLEGAL_STATUS_TRANSITION` | 409 | Provider event skips or reverses the call state |
| `TRANSCRIPT_EXISTS` | 409 | A transcript is already stored for the call |
| `SUMMARY_DISABLED` | 409 | Management summary was turned off for that call |
| `CALL_NOT_TERMINABLE` | 409 | Provider has no session that can be ended |

Inaccessible customers, loans, calls, transcripts, and summaries return `404`, so a caller cannot tell a hidden record from a missing one. The wrong module returns `403`.

List responses use:

```json
{ "items": [], "page": 1, "page_size": 20, "total": 0 }
```

`page_size` max is 100.

## Status values

Both workflows use `INITIATING`, `RINGING`, `CONNECTED`, `COMPLETED`, `FAILED`, `NO_ANSWER`. Customer calls can also become `CANCELLED` when the provider accepts an end request before connect.

`POST /employee/calls/{call_id}/end` does not assume the call ended. Read `provider_terminated`. When it is `false`, keep the returned `status`.

## Recording and phone rules

- Do not send a phone number on either call-creation body. Extra fields are rejected with `422`.
- Customer responses contain `phone_masked` only, such as `********4556`.
- Chairman employee responses include `phone_number` in E.164. That read is audited.
- Completed calls may include `recording_reference` in the form `rec://internal/ECALL...`. It is not a public URL.

## Flow 1: Chairman to branch employee

### Directory

`GET /api/v1/management/employees`

Query: `branch_id`, `role` (`COLLECTION_AGENT`, `BRANCH_MANAGER`, `BRANCH_STAFF`), `status` (`ACTIVE`, `ON_LEAVE`, `INACTIVE`), `name`, `page`, `page_size`.

```http
GET /api/v1/management/employees?branch_id=GL-CHN-01&role=COLLECTION_AGENT&name=Priya
Authorization: Bearer dev-chr-001
```

```json
{
  "items": [
    {
      "employee_id": "EMP-1001",
      "employee_name": "Priya Suresh",
      "role": "COLLECTION_AGENT",
      "branch": {
        "branch_id": "GL-CHN-01",
        "branch_name": "Chennai – Anna Nagar",
        "city": "Chennai"
      },
      "phone_number": "+919840011221",
      "employment_status": "ACTIVE"
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

`GET /api/v1/management/employees/{employee_id}` returns the same employee object.

### Start a call

`POST /api/v1/management/calls`

Header `Idempotency-Key` is required (8–120 characters: letters, numbers, `.`, `_`, `:`, `-`). Repeating the same key and body returns the original call and `Idempotency-Replayed: true`. A second live call to the same employee returns `409 ACTIVE_CALL_EXISTS`.

```json
{
  "employee_id": "EMP-1001",
  "call_reason": "PERFORMANCE_DISCUSSION"
}
```

Other reasons: `COACHING`, `OPERATIONAL_REVIEW`.

```json
{
  "call_id": "MCALL1A2B3C4D5E",
  "call_type": "MANAGEMENT",
  "status": "INITIATING",
  "employee_id": "EMP-1001",
  "customer_id": null,
  "branch_id": "GL-CHN-01",
  "call_reason": "PERFORMANCE_DISCUSSION",
  "provider_call_id": "mock-MCALL1A2B3C4D5E",
  "recording_reference": null,
  "failure_reason": null,
  "started_at": "2026-11-25T14:30:00.000000Z",
  "summary_enabled": true
}
```

If the mock provider rejects the attempt, the same `201` is returned with `status: "FAILED"`. Retry with a new idempotency key. A failed call does not block the next attempt.

### Status and history

- `GET /api/v1/management/calls/{call_id}`
- `GET /api/v1/management/calls/{call_id}/status`
- `GET /api/v1/management/calls`
- `GET /api/v1/management/call-history`
- `GET /api/v1/management/employees/{employee_id}/call-history`

History filters: `date_from`, `date_to`, `employee_id`, `branch_id`, `outcome`, `call_type=MANAGEMENT`. `customer_id` is rejected. These lists contain only the authenticated chairman's management calls. Employee tokens receive `403`.

Status payload:

```json
{
  "call_id": "MCALL1A2B3C4D5E",
  "status": "RINGING",
  "call_outcome": null,
  "provider_call_id": "mock-MCALL1A2B3C4D5E",
  "started_at": "2026-11-25T14:30:00.000000Z",
  "connected_at": null,
  "ended_at": null,
  "duration_seconds": null,
  "failure_reason": null,
  "recording_reference": null
}
```

`call_outcome` on the call record is the telephony result (`COMPLETED`, `NO_ANSWER`, `FAILED`, `CANCELLED`). The conversation outcome lives on the summary.

## Flow 2: Branch employee to customer

### Profile

`GET /api/v1/employee/me`

```json
{
  "employee_id": "EMP-1002",
  "employee_name": "Ananya Gowda",
  "role": "COLLECTION_AGENT",
  "branch_id": "GL-BLR-01",
  "branch_name": "Bangalore – Indiranagar",
  "employment_status": "ACTIVE",
  "assigned_customer_access": "assigned_customers"
}
```

`assigned_customer_access` is `assigned_customers`, `branch_customers`, or `assigned_or_explicitly_granted_customers`.

`GET /api/v1/employee/me/permissions` returns the permission list for that stored role. Collection agents do not receive branch-wide permissions even if the UI sends another role.

### Customers

`GET /api/v1/employee/customers`

Query: `q` (name or customer id), `branch_id`, `overdue=true`, `assigned_only=true`, `page`, `page_size`.

Access:

- Collection agent: customers assigned to that agent.
- Branch manager: customers in that manager's branch only.
- Branch staff: customers assigned to them, plus rows in `customer_access_grants`.

```json
{
  "customer_id": "CUS-10034",
  "customer_name": "Rohit Shenoy",
  "branch": {
    "branch_id": "GL-BLR-01",
    "branch_name": "Bangalore – Indiranagar",
    "city": "Bangalore"
  },
  "assigned_employee_id": "EMP-1002",
  "status": "OVERDUE",
  "phone_masked": "********4556",
  "overdue": true
}
```

`GET /api/v1/employee/customers/{customer_id}` returns the same object.

`GET /api/v1/employee/customers/{customer_id}/loans`

```json
[
  {
    "loan_id": "GL-77402",
    "customer_id": "CUS-10034",
    "product": "MSME Working Capital",
    "emi_amount": 22000,
    "due_date": "2026-11-22",
    "outstanding": 640000
  }
]
```

### Start and track a customer call

`POST /api/v1/employee/calls` with `Idempotency-Key`.

```json
{
  "customer_id": "CUS-10034",
  "call_reason": "EMI_COLLECTION"
}
```

Other reasons: `FOLLOW_UP`, `PAYMENT_REMINDER`.

```json
{
  "call_id": "ECALL9F8E7D6C5B",
  "call_type": "EMPLOYEE_CUSTOMER",
  "status": "INITIATING",
  "employee_id": "EMP-1002",
  "customer_id": "CUS-10034",
  "branch_id": "GL-BLR-01",
  "call_reason": "EMI_COLLECTION",
  "provider_call_id": "mock-ECALL9F8E7D6C5B",
  "recording_reference": null,
  "failure_reason": null,
  "started_at": "2026-11-25T14:40:00.000000Z",
  "summary_enabled": null
}
```

The dialed number is read from the customer record. On-leave employees can open the directory and cannot place a call.

- `GET /api/v1/employee/calls`
- `GET /api/v1/employee/calls/{call_id}`
- `GET /api/v1/employee/calls/{call_id}/status`
- `GET /api/v1/employee/call-history`

Filters: `date_from`, `date_to`, `employee_id`, `customer_id`, `branch_id`, `outcome`, `call_type=EMPLOYEE_CUSTOMER`.

Collection agents and branch staff see their own calls. A branch manager sees calls for their branch and can filter to an employee in that branch. Another branch returns `403` or an empty list, depending on whether the filter itself is illegal.

Call detail adds `employee_name`, `customer_name`, `call_outcome`, `connected_at`, `ended_at`, `duration_seconds`, and `summary_available`.

### End a call

`POST /api/v1/employee/calls/{call_id}/end`

```json
{
  "call_id": "ECALL9F8E7D6C5B",
  "status": "CONNECTED",
  "provider_terminated": false,
  "provider_status": "CONNECTED",
  "duration_seconds": null,
  "ended_at": null
}
```

Poll `GET /api/v1/employee/calls/{call_id}/status` until the provider reports a terminal state. When the provider accepts the hangup, `provider_terminated` is `true` and `status` is `COMPLETED` or `CANCELLED`.

## Transcripts

Only the service token or a valid `X-Call-Webhook-Signature` may submit a transcript. A logged-in employee or chairman receives `403`.

`POST /api/v1/calls/{call_id}/transcript`

```json
{
  "language": "en",
  "consent_recorded": true,
  "submitted_at": "2026-11-25T14:45:00.000000Z",
  "segments": [
    {
      "speaker": "CUSTOMER",
      "text": "My salary was delayed. I will pay Rs 8500 by 2026-11-28.",
      "spoken_at": "2026-11-25T14:44:10.000000Z"
    },
    {
      "speaker": "EMPLOYEE",
      "text": "We will follow up on 2026-11-29.",
      "spoken_at": "2026-11-25T14:44:20.000000Z"
    }
  ]
}
```

Customer-call speakers are `EMPLOYEE` and `CUSTOMER`. Management-call speakers are `CHAIRMAN` and `EMPLOYEE`.

```json
{
  "call_id": "ECALL9F8E7D6C5B",
  "call_type": "EMPLOYEE_CUSTOMER",
  "language": "en",
  "processing_status": "READY",
  "consent_recorded": true,
  "segments": []
}
```

`processing_status` is `READY` after a valid submission, or `REDACTED` after retention. `GET /api/v1/calls/{call_id}/transcript` is limited to the employee on a customer call, or the chairman on their own management call. A branch manager can read the summary and cannot read the transcript. The chairman cannot read employee-customer transcripts.

Sign provider webhooks with hex HMAC-SHA256 of the raw body:

`X-Call-Webhook-Signature: sha256=<digest>`

`POST /api/v1/integrations/telephony/events`

```json
{
  "provider_call_id": "mock-ECALL9F8E7D6C5B",
  "status": "CONNECTED",
  "duration_seconds": 42,
  "event_time": "2026-11-25T14:44:00.000000Z"
}
```

Allowed moves are initiating to ringing, connected, failed, no answer, or cancelled; ringing to connected, failed, no answer, or cancelled; connected to completed, failed, or cancelled.

## Summaries

`POST /api/v1/calls/{call_id}/summary/generate` returns immediately with `summary_status: "PROCESSING"`. Poll `GET /api/v1/calls/{call_id}/summary`.

The extractor fills a promise, date, or delay reason only when the transcript supports it. Anything else stays `null`. An EMI amount spoken by the employee is not stored as a promised amount.

Customer-call summary:

```json
{
  "call_id": "ECALL9F8E7D6C5B",
  "call_type": "EMPLOYEE_CUSTOMER",
  "summary_status": "COMPLETED",
  "call_outcome": "PAYMENT_PROMISED",
  "summary": "Customer explained that salary was delayed. Customer committed to pay 8500 by 2026-11-28.",
  "customer_response": "My salary was delayed. I will pay Rs 8500 by 2026-11-28.",
  "delay_reason": "Salary was delayed",
  "promised_amount": 8500,
  "promised_date": "2026-11-28",
  "customer_concerns": "Salary was delayed",
  "next_action": "Follow up if payment is not received",
  "follow_up_date": "2026-11-29",
  "error_message": null
}
```

`call_outcome` is `PAYMENT_PROMISED`, `ACKNOWLEDGED`, or `NO_COMMITMENT`. `summary_status` is `PROCESSING`, `COMPLETED`, or `FAILED`. Generating before a transcript exists ends in `FAILED`; submit the transcript and call generate again.

If the transcript explicitly says when to follow up, a follow-up row is created for the employee who made the call. A promised date alone does not invent a follow-up date.

Management summaries omit `promised_amount`, `promised_date`, `delay_reason`, `customer_response`, and `customer_concerns`. They include `employee_response` instead. If summaries are disabled for that management call, generate returns `409 SUMMARY_DISABLED`.

The chairman can read a management summary they initiated. They cannot read an employee-customer summary. The employee on the call, and that branch's manager, can read the customer-call summary.

## Follow-ups

`GET /api/v1/employee/follow-ups` returns rows assigned to the authenticated employee. Optional filters: `status`, `customer_id`.

`POST /api/v1/employee/follow-ups`

```json
{
  "customer_id": "CUS-10034",
  "call_id": "ECALL9F8E7D6C5B",
  "promised_amount": 8500,
  "follow_up_date": "2026-11-29",
  "notes": "Customer asked for a reminder"
}
```

```json
{
  "follow_up_id": "FU1234567890",
  "customer_id": "CUS-10034",
  "call_id": "ECALL9F8E7D6C5B",
  "assigned_employee_id": "EMP-1002",
  "branch_id": "GL-BLR-01",
  "promised_amount": 8500,
  "follow_up_date": "2026-11-29",
  "status": "OPEN",
  "notes": "Customer asked for a reminder"
}
```

`PATCH /api/v1/employee/follow-ups/{follow_up_id}` accepts any of `status` (`OPEN`, `COMPLETED`, `RESCHEDULED`, `CANCELLED`), `follow_up_date`, `promised_amount`, and `notes`. Another employee receives `404`.

## Useful demo identities

| Person | Id | Token | Sees |
| --- | --- | --- | --- |
| Chairman | `CHR-001` | `dev-chr-001` | Calling-role employees and their own management calls |
| Priya Suresh, collection agent, Chennai | `EMP-1001` | `dev-emp-1001` | `CUS-10021` |
| Ananya Gowda, collection agent, Bangalore | `EMP-1002` | `dev-emp-1002` | Overdue `CUS-10034` |
| Lakshmi Narayanan, Chennai manager | `EMP-1003` | `dev-emp-1003` | Chennai customers only |
| Divya Rao, Bangalore manager | `EMP-1005` | `dev-emp-1005` | Bangalore customers and Bangalore call metadata |
| Murali S, Erode branch staff | `EMP-1009` | `dev-emp-1009` | Assigned `CUS-10082` |
| Meena Iyer, Chennai branch staff | `EMP-1021` | `dev-emp-1021` | Explicit grant `CUS-10160` only |
| Shalini V, on leave | `EMP-1010` | `dev-emp-1010` | Can view `CUS-10091`, cannot call |
