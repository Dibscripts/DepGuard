from datetime import datetime

from app.models.project import Project
from app.models.scan import Scan, ScanDependency


def test_project_risk_trend_uses_completed_scans_in_chronological_order(client, test_db):
    project = Project(name="Trend Project")
    test_db.add(project)
    test_db.commit()
    test_db.refresh(project)

    earlier = Scan(
        project_id=project.id,
        filename="package.json",
        status="COMPLETED",
        total_dependencies=2,
        scanned_dependencies=2,
        skipped_dependencies=0,
        failed_dependencies=0,
        vulnerability_summary={"total": 2, "high": 1, "medium": 1},
        created_at=datetime(2026, 12, 20, 10),
    )
    later = Scan(
        project_id=project.id,
        filename="package.json",
        status="COMPLETED",
        total_dependencies=1,
        scanned_dependencies=1,
        skipped_dependencies=0,
        failed_dependencies=0,
        vulnerability_summary={"total": 0},
        created_at=datetime(2026, 12, 21, 10),
    )
    failed = Scan(
        project_id=project.id,
        filename="package.json",
        status="FAILED",
        total_dependencies=0,
        scanned_dependencies=0,
        skipped_dependencies=0,
        failed_dependencies=0,
    )
    test_db.add_all([earlier, later, failed])
    test_db.flush()
    test_db.add_all([
        ScanDependency(
            scan_id=earlier.id,
            package_name="alpha",
            ecosystem="npm",
            declared_version="1.0.0",
            scan_status="COMPLETED",
            vulnerable=True,
            total_vulnerabilities=2,
            license_status="COMPLETED",
            outdated_status="OUTDATED",
        ),
        ScanDependency(
            scan_id=earlier.id,
            package_name="beta",
            ecosystem="npm",
            declared_version="1.0.0",
            scan_status="COMPLETED",
            vulnerable=False,
            total_vulnerabilities=0,
            license_status="COMPLETED",
            outdated_status="UP_TO_DATE",
        ),
        ScanDependency(
            scan_id=later.id,
            package_name="alpha",
            ecosystem="npm",
            declared_version="2.0.0",
            scan_status="COMPLETED",
            vulnerable=False,
            total_vulnerabilities=0,
            license_status="COMPLETED",
            outdated_status="UP_TO_DATE",
        ),
    ])
    test_db.commit()

    response = client.get(f"/projects/{project.id}/risk-trend")

    assert response.status_code == 200
    points = response.json()
    assert [point["scan_id"] for point in points] == [earlier.id, later.id]
    assert points[0]["findings"] == 2
    assert points[0]["vulnerable_dependencies"] == 1
    assert points[0]["outdated_dependencies"] == 1
    assert points[1]["findings"] == 0
