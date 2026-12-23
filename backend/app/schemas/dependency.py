from pydantic import BaseModel, Field


class Dependency(BaseModel):

    name: str = Field(min_length=1)

    declared_version: str

    ecosystem: str

    dependency_type: str

    source_file: str | None = None