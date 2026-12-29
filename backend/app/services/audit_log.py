from typing import Any

from sqlalchemy.orm import Session

from app.models.identity import AuditLog


def record_audit(
    db: Session,
    *,
    workspace_id: int,
    actor_user_id: int | None,
    action: str,
    entity_type: str,
    entity_id: int | str | None,
    summary: str,
    details: dict[str, Any] | None = None,
) -> None:
    """Add an immutable workspace audit record to the current transaction."""
    db.add(AuditLog(
        workspace_id=workspace_id,
        actor_user_id=actor_user_id,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        summary=summary[:255],
        details=details or None,
    ))
