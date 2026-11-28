"""Initial calling-module schema.

Tables: branches, employees, principals, customers, loans, customer_access_grants,
management_calls, employee_customer_calls, call_transcripts, call_summaries,
follow_ups, audit_logs, idempotency_records.

This first revision creates the schema from the SQLAlchemy models. Later
changes should be explicit Alembic operations.
"""

from alembic import op

from app.models import Base

revision = "20261125_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    Base.metadata.drop_all(bind=op.get_bind())
