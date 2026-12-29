from app.models.project import Project
from app.models.scan import Scan, ScanDependency


def add_scan(test_db, project_id, filename, version):
    scan = Scan(
        project_id=project_id,
        filename=filename,
        source_type="UPLOAD",
        status="COMPLETED",
        total_dependencies=1,
        scanned_dependencies=1,
        skipped_dependencies=0,
        failed_dependencies=0,
    )
    test_db.add(scan)
    test_db.flush()
    test_db.add(ScanDependency(
        scan_id=scan.id,
        package_name="alpha",
        ecosystem="npm",
        declared_version=version,
        scan_status="COMPLETED",
        vulnerable=False,
        total_vulnerabilities=0,
        license="MIT",
        license_category="PERMISSIVE",
        license_status="COMPLETED",
        outdated_status="UP_TO_DATE",
    ))
    test_db.commit()
    return scan


def test_project_scan_comparison_endpoint(client, test_db):
    project = Project(name="Comparison Project")
    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)
    base = add_scan(test_db, project.id, "package.json", "1.0.0")
    target = add_scan(test_db, project.id, "package.json", "2.0.0")

    response = client.get(
        f"/projects/{project.id}/compare",
        params={"base_scan_id": base.id, "target_scan_id": target.id},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["summary"]["dependencies_changed"] == 1
    assert data["changes"][0]["changed_fields"] == ["version"]


def test_project_scan_comparison_rejects_scan_from_other_project(client, test_db):
    first_project = Project(name="First Project")
    second_project = Project(name="Second Project")
    test_db.add_all([first_project, second_project])
    test_db.commit()
    test_db.refresh(first_project)
    test_db.refresh(second_project)
    base = add_scan(test_db, first_project.id, "package.json", "1.0.0")
    foreign = add_scan(test_db, second_project.id, "package.json", "2.0.0")

    response = client.get(
        f"/projects/{first_project.id}/compare",
        params={"base_scan_id": base.id, "target_scan_id": foreign.id},
    )

    assert response.status_code == 404
