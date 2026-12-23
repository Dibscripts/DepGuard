
from fastapi.testclient import TestClient

from app.main import app
from app.api.scans import check_ecosystem_enabled


client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_parse_package_json(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    content = """
    {
        "dependencies": {
            "express": "^4.18.2",
            "axios": "^1.6.0"
        }
    }
    """

    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "package.json",
                content,
                "application/json"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "success"
    assert data["filename"] == "package.json"
    assert data["total_dependencies"] == 2


def test_unsupported_file():
    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "test.txt",
                "sample content",
                "text/plain"
            )
        }
    )

    assert response.status_code == 415


def test_empty_file(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "requirements.txt",
                "",
                "text/plain"
            )
        }
    )

    assert response.status_code == 400


def test_invalid_package_json(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "package.json",
                "{invalid json}",
                "application/json"
            )
        }
    )

    assert response.status_code == 400


def test_file_size_limit(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    content = "a" * (1024 * 1024 + 1)

    response = client.post(
        "/scans/parse",
        files={"file": ("requirements.txt", content, "text/plain")}
    )

    assert response.status_code == 413


def test_invalid_utf8_file(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "requirements.txt",
                b"\xff\xfe\xfa",
                "text/plain"
            )
        }
    )

    assert response.status_code == 400
    assert "valid UTF-8" in response.json()["detail"]


def test_missing_uploaded_file():
    response = client.post("/scans/parse")

    assert response.status_code == 422


def test_parse_requirements_txt(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    content = """
requests==2.32.3
flask==3.0.0
"""

    response = client.post(
        "/scans/parse",
        files={"file": ("requirements.txt", content, "text/plain")}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "success"
    assert data["total_dependencies"] == 2


def test_parse_package_lock(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    content = """
{
    "name": "test-project",
    "lockfileVersion": 3,
    "packages": {
        "": {
            "name": "test-project"
        },
        "node_modules/express": {
            "version": "4.18.2"
        }
    }
}
"""

    response = client.post(
        "/scans/parse",
        files={
            "file": (
                "package-lock.json",
                content,
                "application/json"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "success"
    assert data["total_dependencies"] == 1


def test_unsupported_ecosystem_disabled():
    from fastapi import HTTPException
    from app.api.scans import check_ecosystem_enabled

    class MockSettings:
        enable_npm = False
        enable_pypi = True

    class MockQuery:
        def filter(self, condition):
            return self

        def first(self):
            return MockSettings()

    class MockDB:
        def query(self, model):
            return MockQuery()

    try:
        check_ecosystem_enabled("package.json", MockDB())
        assert False, "Expected HTTPException was not raised"
    except HTTPException as error:
        assert error.status_code == 403
        assert "npm scanning is disabled" in error.detail


import pytest


@pytest.mark.anyio
async def test_analyze_dependency_file(monkeypatch):
    from types import SimpleNamespace

    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    async def mock_scan_dependencies(dependencies):
        return {
            "total_dependencies": len(dependencies),
            "scanned": len(dependencies),
            "skipped": 0,
            "failed": 0,
            "vulnerability_summary": {
                "total": 0,
                "critical": 0,
                "high": 0,
                "medium": 0,
                "low": 0,
                "unknown": 0
            },
            "dependencies": []
        }

    def mock_save_scan_result(
        db,
        filename,
        scan_result,
        dependencies
    ):
        return SimpleNamespace(id=999)

    monkeypatch.setattr(
        "app.api.scans.scan_dependencies",
        mock_scan_dependencies
    )

    monkeypatch.setattr(
        "app.api.scans.save_scan_result",
        mock_save_scan_result
    )

    response = client.post(
        "/scans/analyze",
        files={
            "file": (
                "package.json",
                '{"dependencies": {"express": "^4.18.2"}}',
                "application/json"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "success"
    assert data["scan_id"] == 999
    assert data["filename"] == "package.json"
    assert data["total_dependencies"] == 1


def test_analyze_invalid_package_json(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    response = client.post(
        "/scans/analyze",
        files={
            "file": (
                "package.json",
                "{invalid json}",
                "application/json"
            )
        }
    )

    assert response.status_code == 400


def test_analyze_unsupported_file():
    response = client.post(
        "/scans/analyze",
        files={
            "file": (
                "test.txt",
                "sample content",
                "text/plain"
            )
        }
    )

    assert response.status_code == 415


def test_analyze_empty_file(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    response = client.post(
        "/scans/analyze",
        files={
            "file": (
                "requirements.txt",
                "",
                "text/plain"
            )
        }
    )

    assert response.status_code == 400


def test_analyze_file_size_limit(monkeypatch):
    monkeypatch.setattr(
        "app.api.scans.check_ecosystem_enabled",
        lambda filename, db: None
    )

    content = "a" * (1024 * 1024 + 1)

    response = client.post(
        "/scans/analyze",
        files={
            "file": (
                "requirements.txt",
                content,
                "text/plain"
            )
        }
    )

    assert response.status_code == 413
