from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.auth import AuthContext, require_admin
from app.db.database import get_db
from app.models.identity import AuditLog, User


router = APIRouter(prefix="/audit-logs", tags=["Workspace Audit History"])


@router.get("/")
def get_audit_logs(
    action: str | None = Query(default=None, max_length=80),
    entity_type: str | None = Query(default=None, max_length=50),
    from_date: date | None = None,
    to_date: date | None = None,
    search: str | None = Query(default=None, max_length=120),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if from_date and to_date and from_date > to_date:
        raise HTTPException(status_code=422, detail="The start date must be before the end date.")

    query = db.query(AuditLog).filter(AuditLog.workspace_id == context.workspace_id)
    if action:
        query = query.filter(AuditLog.action == action)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if from_date:
        query = query.filter(AuditLog.created_at >= datetime.combine(from_date, time.min))
    if to_date:
        query = query.filter(AuditLog.created_at < datetime.combine(to_date + timedelta(days=1), time.min))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.outerjoin(User, User.id == AuditLog.actor_user_id).filter(or_(
            AuditLog.summary.ilike(term),
            AuditLog.entity_id.ilike(term),
            User.email.ilike(term),
            User.clerk_user_id.ilike(term),
        ))

    total = query.with_entities(func.count(AuditLog.id)).scalar() or 0
    logs = query.order_by(AuditLog.created_at.desc(), AuditLog.id.desc()).offset(offset).limit(limit).all()
    return {
        "items": [
            {
                "id": item.id,
                "action": item.action,
                "entity_type": item.entity_type,
                "entity_id": item.entity_id,
                "summary": item.summary,
                "details": item.details,
                "actor": {
                    "user_id": item.actor.id,
                    "email": item.actor.email,
                    "clerk_user_id": item.actor.clerk_user_id,
                } if item.actor else None,
                "created_at": item.created_at,
            }
            for item in logs
        ],
        "total": total,
        "offset": offset,
        "limit": limit,
    }
