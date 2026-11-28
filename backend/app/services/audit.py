from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import AuditLog, Principal
from app.services.ids import new_id


def write_audit(
    db: Session,
    principal: Principal | None,
    action: str,
    resource_type: str,
    resource_id: str,
    details: dict | None = None,
    *,
    actor_id: str | None = None,
    actor_role: str | None = None,
) -> None:
    db.add(
        AuditLog(
            id=new_id("AUD"),
            actor_id=actor_id or (principal.id if principal else "system"),
            actor_role=actor_role or (principal.principal_type if principal else "SYSTEM"),
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details or {},
            created_at=datetime.now(timezone.utc),
        )
    )
