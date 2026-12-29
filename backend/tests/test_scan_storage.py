from datetime import datetime

from app.services.scan_storage import parse_osv_datetime


def test_parse_osv_datetime_utc():
    result = parse_osv_datetime("2026-12-24T10:30:00Z")

    assert result == datetime(2026, 12, 24, 10, 30, 0)


def test_parse_osv_datetime_with_timezone_offset():
    result = parse_osv_datetime("2026-12-24T12:00:00+05:30")

    # 12:00 at UTC+05:30 equals 06:30 UTC
    assert result == datetime(2026, 12, 24, 6, 30, 0)


def test_parse_osv_datetime_invalid_value():
    assert parse_osv_datetime("invalid-date") is None


def test_parse_osv_datetime_none():
    assert parse_osv_datetime(None) is None


import pytest

from app.services.scan_storage import save_scan_result


class MockDatabase:
    def __init__(self):
        self.rollback_called = False

    def add(self, record):
        pass

    def flush(self):
        raise RuntimeError("Database operation failed")

    def rollback(self):
        self.rollback_called = True


def test_save_scan_result_rolls_back_on_database_error():
    db = MockDatabase()

    scan_result = {
        "total_dependencies": 0,
        "scanned_dependencies": 0,
        "skipped_dependencies": 0,
        "failed_dependencies": 0,
        "summary": {},
        "results": []
    }

    with pytest.raises(RuntimeError, match="Database operation failed"):
        save_scan_result(
            db=db,
            filename="package.json",
            scan_result=scan_result,
            dependencies=[],
            workspace_id=1,
            created_by_user_id=1,
        )

    assert db.rollback_called is True


from app.models.project import Project
from app.models.scan import Scan
from app.services.scan_storage import save_scan_result


def test_save_scan_result_with_project_id(test_db):
    project = Project(name="Storage Test Project")

    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)

    scan_result = {
        "total_dependencies": 0,
        "scanned_dependencies": 0,
        "skipped_dependencies": 0,
        "failed_dependencies": 0,
        "summary": {},
        "results": []
    }

    saved_scan = save_scan_result(
        db=test_db,
        filename="package.json",
        scan_result=scan_result,
        dependencies=[],
        workspace_id=1,
        created_by_user_id=1,
        project_id=project.id
    )

    assert saved_scan.project_id == project.id


def test_save_scan_result_without_project_id(test_db):
    scan_result = {
        "total_dependencies": 0,
        "scanned_dependencies": 0,
        "skipped_dependencies": 0,
        "failed_dependencies": 0,
        "summary": {},
        "results": []
    }

    saved_scan = save_scan_result(
        db=test_db,
        filename="package.json",
        scan_result=scan_result,
        dependencies=[],
        workspace_id=1,
        created_by_user_id=1,
    )

    assert saved_scan.project_id is None
