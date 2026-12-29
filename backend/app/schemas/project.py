
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None
    repository_url: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Project name cannot be empty")

        return value

    @field_validator("repository_url")
    @classmethod
    def validate_repository_url(cls, value):
        if value is not None:
            value = value.strip()
            return value or None

        return value


class ProjectUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100
    )
    description: str | None = None
    repository_url: str | None = Field(default=None, max_length=500)

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):
        if value is None:
            raise ValueError("Project name cannot be null")

        if isinstance(value, str):
            value = value.strip()

            if not value:
                raise ValueError("Project name cannot be empty")

        return value

    @field_validator("repository_url")
    @classmethod
    def validate_repository_url(cls, value):
        if value is not None:
            value = value.strip()
            return value or None

        return value


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str | None
    repository_url: str | None
    is_archived: bool
    created_at: datetime

    model_config = {"from_attributes": True}
