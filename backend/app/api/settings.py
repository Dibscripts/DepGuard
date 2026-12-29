
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.auth import AuthContext, get_current_user, require_admin
from app.models.settings import Settings
from app.schemas.settings import SettingsUpdate, SettingsResponse
from app.services.audit_log import record_audit


router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


@router.get("/", response_model=SettingsResponse)
def get_settings(
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    settings = db.query(Settings).filter(
        Settings.workspace_id == context.workspace_id
    ).first()

    if settings is None:
        settings = Settings(
            workspace_id=context.workspace_id,
            workspace_name="My Workspace",
            workspace_description=(
                "Dependency security monitoring workspace."
            ),
            theme="system",
            max_file_size_mb=1,
            enable_npm=True,
            enable_pypi=True
        )

        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


@router.put("/", response_model=SettingsResponse)
def update_settings(
    settings_data: SettingsUpdate,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(require_admin),
):
    settings = db.query(Settings).filter(
        Settings.workspace_id == context.workspace_id
    ).first()

    if settings is None:
        settings = Settings(workspace_id=context.workspace_id)
        db.add(settings)

    previous = {
        "workspace_name": settings.workspace_name,
        "workspace_description": settings.workspace_description,
        "theme": settings.theme,
        "max_file_size_mb": settings.max_file_size_mb,
        "enable_npm": settings.enable_npm,
        "enable_pypi": settings.enable_pypi,
    }
    settings.workspace_name = settings_data.workspace_name
    settings.workspace_description = (
        settings_data.workspace_description
    )
    settings.theme = settings_data.theme
    settings.max_file_size_mb = (
        settings_data.max_file_size_mb
    )
    settings.enable_npm = settings_data.enable_npm
    settings.enable_pypi = settings_data.enable_pypi

    current = {
        "workspace_name": settings.workspace_name,
        "workspace_description": settings.workspace_description,
        "theme": settings.theme,
        "max_file_size_mb": settings.max_file_size_mb,
        "enable_npm": settings.enable_npm,
        "enable_pypi": settings.enable_pypi,
    }
    if previous != current:
        changed = {
            key: ({"changed": True} if key == "workspace_description" else {"before": previous[key], "after": current[key]})
            for key in current
            if previous[key] != current[key]
        }
        record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="WORKSPACE_SETTINGS_UPDATED", entity_type="WORKSPACE_SETTINGS", entity_id=settings.id or context.workspace_id, summary="Updated workspace settings", details=changed)

    db.commit()
    db.refresh(settings)

    return settings
