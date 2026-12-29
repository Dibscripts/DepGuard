from datetime import datetime
from types import SimpleNamespace

from app.services.scan_comparison import compare_scans


def dependency(name, version, vuln_id=None, outdated="UP_TO_DATE", license="MIT"):
    findings = []
    if vuln_id:
        findings.append(SimpleNamespace(
            vulnerability_id=vuln_id,
            severity="HIGH",
            aliases=[],
        ))
    return SimpleNamespace(
        package_name=name,
        ecosystem="npm",
        declared_version=version,
        vulnerable=bool(findings),
        findings=findings,
        license=license,
        license_status="COMPLETED",
        outdated_status=outdated,
        latest_version="3.0.0" if outdated == "OUTDATED" else version,
        scan_status="COMPLETED",
    )


def scan(scan_id, dependencies):
    return SimpleNamespace(
        id=scan_id,
        created_at=datetime(2026, 12, 24, 12, scan_id),
        dependencies=dependencies,
    )


def test_compare_scans_reports_dependency_and_finding_changes():
    base = scan(1, [
        dependency("alpha", "1.0.0", "CVE-OLD", outdated="OUTDATED"),
        dependency("removed", "1.0.0"),
    ])
    target = scan(2, [
        dependency("alpha", "2.0.0", "CVE-NEW"),
        dependency("added", "1.0.0", outdated="OUTDATED"),
    ])

    result = compare_scans(base, target)

    assert result["summary"] == {
        "base_dependencies": 2,
        "target_dependencies": 2,
        "dependencies_added": 1,
        "dependencies_removed": 1,
        "dependencies_changed": 1,
        "vulnerabilities_added": 1,
        "vulnerabilities_resolved": 1,
        "outdated_added": 1,
        "outdated_resolved": 1,
    }
    changed_alpha = next(item for item in result["changes"] if item["package_name"] == "alpha")
    assert "version" in changed_alpha["changed_fields"]
    assert "vulnerabilities" in changed_alpha["changed_fields"]
