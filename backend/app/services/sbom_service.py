"""Build standards-based SBOM documents from a saved scan."""

from datetime import datetime, timezone
from hashlib import sha256
import re
from urllib.parse import quote
from uuid import uuid4


def package_url(ecosystem: str, name: str, version: str | None = None) -> str:
    ecosystem_name = ecosystem.strip().lower()
    package_type = {"npm": "npm", "pypi": "pypi"}.get(ecosystem_name)
    if package_type is None:
        package_type = quote(ecosystem_name, safe=".-")

    clean_name = name.strip()
    if ecosystem_name == "pypi":
        clean_name = re.sub(r"[-_.]+", "-", clean_name).lower()
    if ecosystem_name == "npm" and clean_name.startswith("@") and "/" in clean_name:
        scope, package_name = clean_name[1:].split("/", 1)
        path = f"{quote('@' + scope, safe='.-_')}/{quote(package_name, safe='.-_')}"
    else:
        path = quote(clean_name, safe=".-_")
    url = f"pkg:{package_type}/{path}"
    if version:
        url += f"@{quote(version.strip(), safe='.+-_')}"
    return url


def _scan_name(scan) -> str:
    if scan.project:
        return scan.project.name
    if scan.repository_url:
        return scan.repository_url.rstrip("/").rsplit("/", 1)[-1]
    return scan.filename


def _utc_iso(value: datetime | None = None) -> str:
    timestamp = value or datetime.now(timezone.utc)
    if timestamp.tzinfo is None:
        timestamp = timestamp.replace(tzinfo=timezone.utc)
    else:
        timestamp = timestamp.astimezone(timezone.utc)
    return timestamp.isoformat().replace("+00:00", "Z")


def _affected_version_entries(dependency, finding) -> list[dict]:
    entries = [{"version": dependency.declared_version, "status": "affected"}]
    package_type = {"npm": "npm", "pypi": "pypi"}.get(
        dependency.ecosystem.strip().lower()
    )
    if not package_type:
        return entries

    for version_range in finding.affected_versions or []:
        if not isinstance(version_range, dict):
            continue
        constraints = []
        introduced = version_range.get("introduced_version")
        fixed = version_range.get("fixed_version")
        if introduced and introduced != "*":
            constraints.append(f">={introduced}")
        if fixed:
            constraints.append(f"<{fixed}")
        if constraints:
            entries.append({"range": f"vers:{package_type}/{'|'.join(constraints)}", "status": "affected"})
    return entries


def build_cyclonedx(scan) -> dict:
    components = []
    vulnerability_map = {}

    for dependency in scan.dependencies:
        purl = package_url(
            dependency.ecosystem,
            dependency.package_name,
            dependency.declared_version,
        )
        properties = [
            {"name": "depguard:scan-status", "value": dependency.scan_status},
            {"name": "depguard:vulnerable", "value": str(bool(dependency.vulnerable)).lower()},
            {"name": "depguard:update-status", "value": dependency.outdated_status},
        ]
        if dependency.latest_version:
            properties.append({"name": "depguard:latest-version", "value": dependency.latest_version})

        component = {
            "type": "library",
            "name": dependency.package_name,
            "version": dependency.declared_version,
            "purl": purl,
            "bom-ref": purl,
            "properties": properties,
        }
        if dependency.license and dependency.license.upper() != "UNKNOWN":
            component["licenses"] = [{"license": {"name": dependency.license}}]
        if dependency.dependency_type:
            component["scope"] = "optional" if "dev" in dependency.dependency_type.lower() else "required"
        components.append(component)

        for finding in dependency.findings:
            vuln_id = finding.vulnerability_id
            vulnerability = vulnerability_map.setdefault(vuln_id, {
                "id": vuln_id,
                "source": {"name": "OSV", "url": f"https://osv.dev/vulnerability/{quote(vuln_id, safe='')}"},
                "affects": [],
            })
            if finding.summary:
                vulnerability.setdefault("description", finding.summary)
            severity = (finding.severity or "").lower()
            if severity in {"critical", "high", "medium", "low", "info"}:
                vulnerability.setdefault("ratings", [{"severity": severity, "method": "other"}])
            vulnerability["affects"].append({
                "ref": purl,
                "versions": _affected_version_entries(dependency, finding),
            })
            references = vulnerability.setdefault("references", [])
            for alias in finding.aliases or []:
                if alias and not any(item.get("id") == alias for item in references):
                    references.append({"id": alias, "source": {"name": "OSV"}})
            advisories = vulnerability.setdefault("advisories", [])
            for reference in finding.advisory_references or []:
                url = reference.get("url") if isinstance(reference, dict) else None
                if url and not any(item.get("url") == url for item in advisories):
                    advisories.append({"url": url})

    root_ref = f"depguard:scan:{scan.id}"

    result = {
        "$schema": "http://cyclonedx.org/schema/bom-1.6.schema.json",
        "bomFormat": "CycloneDX",
        "specVersion": "1.6",
        "serialNumber": f"urn:uuid:{uuid4()}",
        "version": 1,
        "metadata": {
            "timestamp": _utc_iso(),
            "tools": {"components": [{"type": "application", "name": "DepGuard", "version": "1.0.0"}]},
            "component": {"type": "application", "name": _scan_name(scan), "bom-ref": root_ref},
            "properties": [{"name": "depguard:scan-created-at", "value": _utc_iso(scan.created_at)}] if scan.created_at else [],
        },
        "components": components,
        "dependencies": [{"ref": root_ref, "dependsOn": [component["bom-ref"] for component in components]}],
    }
    if vulnerability_map:
        result["vulnerabilities"] = list(vulnerability_map.values())
    return result


def _spdx_license(license_name: str | None) -> str:
    if not license_name or license_name.upper() in {"UNKNOWN", "NOASSERTION"}:
        return "NOASSERTION"
    normalized = license_name.strip()
    known = {
        "MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC",
        "GPL-2.0-only", "GPL-2.0-or-later", "GPL-3.0-only", "GPL-3.0-or-later",
        "LGPL-2.1-only", "LGPL-3.0-only", "MPL-2.0", "Unlicense", "CC0-1.0",
    }
    return normalized if normalized in known else "NOASSERTION"


def build_spdx(scan) -> dict:
    namespace = f"https://depguard.local/spdx/{scan.id}/{uuid4()}"

    packages = []
    relationships = [{"spdxElementId": "SPDXRef-DOCUMENT", "relationshipType": "DESCRIBES", "relatedSpdxElement": "SPDXRef-Root"}]
    for dependency in scan.dependencies:
        identity = f"{dependency.ecosystem}:{dependency.package_name}@{dependency.declared_version}"
        package_id = "SPDXRef-Package-" + sha256(identity.encode("utf-8")).hexdigest()[:16]
        package = {
            "name": dependency.package_name,
            "SPDXID": package_id,
            "versionInfo": dependency.declared_version,
            "downloadLocation": "NOASSERTION",
            "filesAnalyzed": False,
            "licenseConcluded": "NOASSERTION",
            "licenseDeclared": _spdx_license(dependency.license),
            "copyrightText": "NOASSERTION",
            "primaryPackagePurpose": "LIBRARY",
            "externalRefs": [{
                "referenceCategory": "PACKAGE-MANAGER",
                "referenceType": "purl",
                "referenceLocator": package_url(dependency.ecosystem, dependency.package_name, dependency.declared_version),
            }],
        }
        packages.append(package)
        relationships.append({"spdxElementId": "SPDXRef-Root", "relationshipType": "DEPENDS_ON", "relatedSpdxElement": package_id})

    root_package = {
        "name": _scan_name(scan),
        "SPDXID": "SPDXRef-Root",
        "downloadLocation": scan.repository_url or "NOASSERTION",
        "filesAnalyzed": False,
        "licenseConcluded": "NOASSERTION",
        "licenseDeclared": "NOASSERTION",
        "copyrightText": "NOASSERTION",
        "primaryPackagePurpose": "APPLICATION",
    }

    return {
        "spdxVersion": "SPDX-2.3",
        "dataLicense": "CC0-1.0",
        "SPDXID": "SPDXRef-DOCUMENT",
        "name": _scan_name(scan),
        "documentNamespace": namespace,
        "creationInfo": {"created": _utc_iso(), "creators": ["Tool: DepGuard-1.0.0"]},
        "packages": [root_package, *packages],
        "relationships": relationships,
    }
