import json

from app.models.scan import Scan, ScanDependency


def test_download_cyclonedx_sbom(client, test_db):
    scan = Scan(
        filename="requirements.txt",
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
        package_name="requests",
        ecosystem="PyPI",
        declared_version="2.31.0",
        scan_status="COMPLETED",
        vulnerable=False,
        total_vulnerabilities=0,
        license="Apache-2.0",
        license_category="PERMISSIVE",
        license_status="COMPLETED",
        outdated_status="UP_TO_DATE",
    ))
    test_db.commit()

    response = client.get(f"/scan-history/{scan.id}/sbom/cyclonedx")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/json")
    assert response.headers["content-disposition"] == (
        f'attachment; filename="depguard-scan-{scan.id}.cdx.json"'
    )
    document = json.loads(response.text)
    assert document["bomFormat"] == "CycloneDX"
    assert document["components"][0]["purl"] == "pkg:pypi/requests@2.31.0"


def test_download_spdx_sbom(client, test_db):
    scan = Scan(
        filename="package.json",
        source_type="UPLOAD",
        status="COMPLETED",
        total_dependencies=0,
        scanned_dependencies=0,
        skipped_dependencies=0,
        failed_dependencies=0,
    )
    test_db.add(scan)
    test_db.commit()

    response = client.get(f"/scan-history/{scan.id}/sbom/spdx")

    assert response.status_code == 200
    document = response.json()
    assert document["spdxVersion"] == "SPDX-2.3"
    assert document["packages"][0]["SPDXID"] == "SPDXRef-Root"


def test_sbom_export_rejects_missing_or_incomplete_scans(client, test_db):
    assert client.get("/scan-history/99999/sbom/spdx").status_code == 404

    scan = Scan(
        filename="package.json",
        source_type="UPLOAD",
        status="FAILED",
        total_dependencies=0,
        scanned_dependencies=0,
        skipped_dependencies=0,
        failed_dependencies=0,
    )
    test_db.add(scan)
    test_db.commit()

    assert client.get(f"/scan-history/{scan.id}/sbom/spdx").status_code == 409
