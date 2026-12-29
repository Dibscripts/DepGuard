"""Compare dependency inventories from two completed scans."""


def _dependency_key(dependency) -> tuple[str, str]:
    return dependency.ecosystem.strip().lower(), dependency.package_name.strip().lower()


def _vulnerabilities(dependency) -> list[dict]:
    return sorted(
        [
            {
                "id": finding.vulnerability_id,
                "severity": finding.severity,
                "aliases": sorted(finding.aliases or []),
            }
            for finding in dependency.findings
        ],
        key=lambda item: item["id"],
    )


def _snapshot(dependency) -> dict:
    return {
        "package_name": dependency.package_name,
        "ecosystem": dependency.ecosystem,
        "version": dependency.declared_version,
        "vulnerable": bool(dependency.vulnerable),
        "vulnerabilities": _vulnerabilities(dependency),
        "license": dependency.license,
        "license_status": dependency.license_status,
        "outdated_status": dependency.outdated_status,
        "latest_version": dependency.latest_version,
        "scan_status": dependency.scan_status,
    }


def _finding_keys(ecosystem: str, package_name: str, findings: list[dict]) -> set[tuple[str, str, str]]:
    return {
        (ecosystem.lower(), package_name.lower(), finding["id"])
        for finding in findings
    }


def compare_scans(base_scan, target_scan) -> dict:
    base = {_dependency_key(item): item for item in base_scan.dependencies}
    target = {_dependency_key(item): item for item in target_scan.dependencies}
    changes = []
    findings_added = set()
    findings_resolved = set()
    outdated_added = 0
    outdated_resolved = 0

    for key in sorted(base.keys() | target.keys()):
        before_dependency = base.get(key)
        after_dependency = target.get(key)

        if before_dependency is None:
            after = _snapshot(after_dependency)
            changes.append({"type": "ADDED", "package_name": after["package_name"], "ecosystem": after["ecosystem"], "changed_fields": ["dependency"], "before": None, "after": after})
            findings_added.update(_finding_keys(after["ecosystem"], after["package_name"], after["vulnerabilities"]))
            if after["outdated_status"].upper() == "OUTDATED":
                outdated_added += 1
            continue

        if after_dependency is None:
            before = _snapshot(before_dependency)
            changes.append({"type": "REMOVED", "package_name": before["package_name"], "ecosystem": before["ecosystem"], "changed_fields": ["dependency"], "before": before, "after": None})
            findings_resolved.update(_finding_keys(before["ecosystem"], before["package_name"], before["vulnerabilities"]))
            continue

        before = _snapshot(before_dependency)
        after = _snapshot(after_dependency)
        changed_fields = []
        for field in ("version", "license", "license_status", "outdated_status", "latest_version", "scan_status", "vulnerable", "vulnerabilities"):
            if before[field] != after[field]:
                changed_fields.append(field)

        before_findings = _finding_keys(before["ecosystem"], before["package_name"], before["vulnerabilities"])
        after_findings = _finding_keys(after["ecosystem"], after["package_name"], after["vulnerabilities"])
        findings_added.update(after_findings - before_findings)
        findings_resolved.update(before_findings - after_findings)
        if before["outdated_status"].upper() != "OUTDATED" and after["outdated_status"].upper() == "OUTDATED":
            outdated_added += 1
        elif before["outdated_status"].upper() == "OUTDATED" and after["outdated_status"].upper() == "UP_TO_DATE":
            outdated_resolved += 1

        if changed_fields:
            changes.append({"type": "CHANGED", "package_name": after["package_name"], "ecosystem": after["ecosystem"], "changed_fields": changed_fields, "before": before, "after": after})

    counts = {change_type: sum(item["type"] == change_type for item in changes) for change_type in ("ADDED", "REMOVED", "CHANGED")}
    return {
        "base_scan": {"id": base_scan.id, "created_at": base_scan.created_at},
        "target_scan": {"id": target_scan.id, "created_at": target_scan.created_at},
        "summary": {
            "base_dependencies": len(base),
            "target_dependencies": len(target),
            "dependencies_added": counts["ADDED"],
            "dependencies_removed": counts["REMOVED"],
            "dependencies_changed": counts["CHANGED"],
            "vulnerabilities_added": len(findings_added),
            "vulnerabilities_resolved": len(findings_resolved),
            "outdated_added": outdated_added,
            "outdated_resolved": outdated_resolved,
        },
        "changes": changes,
    }
