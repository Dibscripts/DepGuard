from datetime import datetime
from types import SimpleNamespace

from app.services.sbom_service import build_cyclonedx, build_spdx, package_url


def make_scan():
    finding = SimpleNamespace(
        vulnerability_id="GHSA-abcd-1234-efgh",
        summary="Example vulnerability",
        severity="HIGH",
        aliases=["CVE-2026-12345"],
        affected_versions=[{"introduced_version": "0", "fixed_version": "1.1.0"}],
        advisory_references=[{"url": "https://example.test/advisory"}],
    )
    dependency = SimpleNamespace(
        ecosystem="npm",
        package_name="@sample/library",
        declared_version="1.0.0",
        dependency_type="dependencies",
        scan_status="COMPLETED",
        vulnerable=True,
        outdated_status="OUTDATED",
        latest_version="1.2.0",
        license="MIT",
        findings=[finding],
    )
    return SimpleNamespace(
        id=42,
        filename="package.json",
        repository_url=None,
        project=None,
        created_at=datetime(2026, 12, 24, 12, 0, 0),
        dependencies=[dependency],
    )


def test_package_url_normalizes_supported_ecosystems():
    assert package_url("npm", "@sample/library", "1.0.0") == "pkg:npm/%40sample/library@1.0.0"
    assert package_url("PyPI", "Foo_Bar.baz", "2.0") == "pkg:pypi/foo-bar-baz@2.0"


def test_cyclonedx_contains_components_licenses_and_findings():
    document = build_cyclonedx(make_scan())

    assert document["bomFormat"] == "CycloneDX"
    assert document["specVersion"] == "1.6"
    assert document["components"][0]["purl"] == "pkg:npm/%40sample/library@1.0.0"
    assert document["components"][0]["licenses"][0]["license"]["name"] == "MIT"
    assert document["dependencies"][0]["dependsOn"] == [document["components"][0]["bom-ref"]]
    assert document["vulnerabilities"][0]["id"] == "GHSA-abcd-1234-efgh"
    assert document["vulnerabilities"][0]["affects"][0]["ref"] == document["components"][0]["bom-ref"]
    assert document["vulnerabilities"][0]["affects"][0]["versions"][1]["range"] == "vers:npm/>=0|<1.1.0"
    assert document["vulnerabilities"][0]["references"][0]["id"] == "CVE-2026-12345"


def test_spdx_contains_package_and_dependency_relationship():
    document = build_spdx(make_scan())

    assert document["spdxVersion"] == "SPDX-2.3"
    assert document["packages"][1]["licenseDeclared"] == "MIT"
    assert document["packages"][1]["externalRefs"][0]["referenceLocator"] == "pkg:npm/%40sample/library@1.0.0"
    assert document["relationships"][1]["relationshipType"] == "DEPENDS_ON"
