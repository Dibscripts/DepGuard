
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class SettingsUpdate(BaseModel):
    workspace_name: str = Field(
        min_length=1,
        max_length=100
    )

    workspace_description: str | None = None

    theme: str = Field(
        default="system",
        pattern="^(light|dark|system)$"
    )

    max_file_size_mb: int = Field(
        default=1,
        ge=1,
        le=1
    )

    enable_npm: bool = True

    enable_pypi: bool = True


class SettingsResponse(BaseModel):
    id: int
    workspace_name: str
    workspace_description: str | None
    theme: str
    max_file_size_mb: int
    enable_npm: bool
    enable_pypi: bool
    updated_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
