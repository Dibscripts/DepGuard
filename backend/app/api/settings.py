
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.settings import Settings
from app.schemas.settings import SettingsUpdate, SettingsResponse

router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


@router.get("/", response_model=SettingsResponse)
def get_settings(
    db: Session = Depends(get_db)
):
    settings = db.query(Settings).filter(
        Settings.id == 1
    ).first()

    if settings is None:
        settings = Settings(
            id=1,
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
    db: Session = Depends(get_db)
):
    settings = db.query(Settings).filter(
        Settings.id == 1
    ).first()

    if settings is None:
        settings = Settings(id=1)
        db.add(settings)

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

    db.commit()
    db.refresh(settings)

    return settings
