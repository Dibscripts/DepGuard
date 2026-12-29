import pytest
from pydantic import ValidationError

from app.schemas.project import ProjectUpdate


def test_project_update_without_name():
    data = ProjectUpdate(description="Updated description")

    assert data.model_dump(exclude_unset=True) == {
        "description": "Updated description"
    }


def test_project_update_with_valid_name():
    data = ProjectUpdate(name="DepGuard Updated")

    assert data.name == "DepGuard Updated"


def test_project_update_rejects_null_name():
    with pytest.raises(ValidationError):
        ProjectUpdate(name=None)


def test_project_update_rejects_empty_name():
    with pytest.raises(ValidationError):
        ProjectUpdate(name="")