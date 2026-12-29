
from datetime import datetime

from app.models.project import Project
from app.models.scan import Scan


def test_create_project(client):
    response = client.post(
        "/projects/",
        json={
            "name": "Test Project",
            "description": "Project API testing",
            "repository_url": "https://github.com/example/test-project"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Test Project"
    assert data["description"] == "Project API testing"
    assert data["repository_url"] == "https://github.com/example/test-project"
    assert data["is_archived"] is False


def test_get_projects(client):
    client.post("/projects/", json={"name": "Project A"})
    client.post("/projects/", json={"name": "Project B"})

    response = client.get("/projects/")

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_update_project(client):
    created = client.post(
        "/projects/",
        json={"name": "Original Project"}
    )

    project_id = created.json()["id"]

    response = client.put(
        f"/projects/{project_id}",
        json={
            "name": "Updated Project",
            "repository_url": "https://github.com/example/updated"
        }
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Project"
    assert response.json()["repository_url"] == "https://github.com/example/updated"


def test_archive_and_restore_project(client):
    created = client.post(
        "/projects/",
        json={"name": "Archive Test"}
    )

    project_id = created.json()["id"]

    archive_response = client.patch(
        f"/projects/{project_id}/archive"
    )

    assert archive_response.status_code == 200
    assert archive_response.json()["is_archived"] is True

    active_projects = client.get("/projects/").json()

    assert len(active_projects) == 0

    all_projects = client.get(
        "/projects/?include_archived=true"
    ).json()

    assert len(all_projects) == 1

    restore_response = client.patch(
        f"/projects/{project_id}/restore"
    )

    assert restore_response.status_code == 200
    assert restore_response.json()["is_archived"] is False


def test_project_summary_without_scans(client):
    created = client.post(
        "/projects/",
        json={"name": "Empty Project"}
    )

    project_id = created.json()["id"]

    response = client.get(
        f"/projects/{project_id}/summary"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total_scans"] == 0
    assert data["last_scanned_at"] is None
    assert data["latest_scan"] is None
    assert data["latest_completed_scan"] is None


def test_project_summary_with_completed_scan(client, test_db):
    project = Project(name="Scanned Project")

    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)

    scan = Scan(
        project_id=project.id,
        filename="package.json",
        source_type="UPLOAD",
        status="COMPLETED",
        total_dependencies=5,
        scanned_dependencies=5,
        skipped_dependencies=0,
        failed_dependencies=0,
        vulnerability_summary={
            "total": 2,
            "critical": 0,
            "high": 1,
            "medium": 1,
            "low": 0,
            "unknown": 0
        }
    )

    test_db.add(scan)
    test_db.commit()

    response = client.get(
        f"/projects/{project.id}/summary"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total_scans"] == 1
    assert data["latest_scan"]["status"] == "COMPLETED"
    assert data["latest_completed_scan"]["total_dependencies"] == 5
    assert data["latest_completed_scan"]["vulnerability_summary"]["high"] == 1


def test_project_summary_keeps_latest_completed_scan_after_failed_scan(
    client,
    test_db
):
    project = Project(name="Failed Scan Project")

    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)

    completed_scan = Scan(
        project_id=project.id,
        filename="package.json",
        status="COMPLETED",
        total_dependencies=5,
        scanned_dependencies=5,
        skipped_dependencies=0,
        failed_dependencies=0,
        vulnerability_summary={"total": 2}
    )

    test_db.add(completed_scan)
    test_db.commit()

    failed_scan = Scan(
        project_id=project.id,
        filename="package.json",
        status="FAILED",
        total_dependencies=0,
        scanned_dependencies=0,
        skipped_dependencies=0,
        failed_dependencies=0,
        vulnerability_summary=None
    )

    test_db.add(failed_scan)
    test_db.commit()

    response = client.get(
        f"/projects/{project.id}/summary"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["latest_scan"]["status"] == "FAILED"
    assert data["latest_completed_scan"]["id"] == completed_scan.id
    assert data["latest_completed_scan"]["vulnerability_summary"] == {"total": 2}


def test_project_not_found(client):
    response = client.get("/projects/99999")

    assert response.status_code == 404


def test_delete_project_preserves_scans(client, test_db):
    project = Project(name="Delete Test Project")

    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)

    scan = Scan(
        project_id=project.id,
        filename="package.json",
        status="COMPLETED",
        total_dependencies=1,
        scanned_dependencies=1,
        skipped_dependencies=0,
        failed_dependencies=0
    )

    test_db.add(scan)
    test_db.commit()

    scan_id = scan.id
    project_id = project.id

    response = client.delete(
        f"/projects/{project_id}"
    )

    assert response.status_code == 204

    test_db.expire_all()

    saved_scan = test_db.query(Scan).filter(
        Scan.id == scan_id
    ).first()

    assert saved_scan is not None
    assert saved_scan.project_id is None
