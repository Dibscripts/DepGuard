
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.scan import Scan, ScanDependency, VulnerabilityFinding
from app.services.audit_log import record_audit


def parse_osv_datetime(value):
    if not value:
        return None

    try:
        parsed = datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if parsed.tzinfo is not None:
            parsed = parsed.astimezone(timezone.utc).replace(
                tzinfo=None
            )

        return parsed

    except (ValueError, TypeError, AttributeError):
        return None


def save_scan_result(
    db: Session,
    filename: str,
    scan_result: dict,
    dependencies: list,
    workspace_id: int,
    created_by_user_id: int,
    source_type: str = "UPLOAD",
    repository_url: str | None = None,
    repository_branch: str | None = None,
    project_id: int | None = None,
):
    try:
        new_scan = Scan(
            project_id=project_id,
            workspace_id=workspace_id,
            created_by_user_id=created_by_user_id,
            filename=filename,
            source_type=source_type,
            repository_url=repository_url,
            repository_branch=repository_branch,
            status="COMPLETED",
            total_dependencies=scan_result["total_dependencies"],
            scanned_dependencies=scan_result["scanned_dependencies"],
            skipped_dependencies=scan_result["skipped_dependencies"],
            failed_dependencies=scan_result["failed_dependencies"],
            vulnerability_summary=scan_result["summary"]
        )

        db.add(new_scan)
        db.flush()

        dependency_lookup = {
            (
                dependency["name"],
                dependency["ecosystem"],
                dependency["declared_version"]
            ): dependency
            for dependency in dependencies
        }

        for result in scan_result["results"]:
            original = dependency_lookup.get(
                (
                    result["package_name"],
                    result["ecosystem"],
                    result["declared_version"]
                ),
                {}
            )

            new_dependency = ScanDependency(
                scan_id=new_scan.id,
                package_name=result["package_name"],
                ecosystem=result["ecosystem"],
                declared_version=result["declared_version"],
                dependency_type=original.get("dependency_type"),
                scan_status=result["scan_status"],
                vulnerable=result.get("vulnerable", False),
                total_vulnerabilities=result.get("total_vulnerabilities", 0),
                license=result.get("license", "UNKNOWN"),
                license_category=result.get("license_category", "UNKNOWN"),
                license_status=result.get("license_status", "SKIPPED"),
                outdated_status=result.get("outdated_status", "SKIPPED"),
                latest_version=result.get("latest_version")
            )

            db.add(new_dependency)
            db.flush()

            for vulnerability in result.get("vulnerabilities", []):
                finding = VulnerabilityFinding(
                    dependency_id=new_dependency.id,
                    vulnerability_id=vulnerability.get("id"),
                    summary=vulnerability.get("summary"),
                    severity=vulnerability.get("severity", "UNKNOWN"),
                    aliases=vulnerability.get("aliases", []),
                    published=parse_osv_datetime(
                        vulnerability.get("published")
                    ),
                    modified=parse_osv_datetime(
                        vulnerability.get("modified")
                    ),
                    affected_versions=vulnerability.get(
                        "affected_versions", []
                    ),
                    advisory_references=vulnerability.get(
                        "references", []
                    )
                )

                db.add(finding)

        record_audit(
            db,
            workspace_id=workspace_id,
            actor_user_id=created_by_user_id,
            action="SCAN_COMPLETED",
            entity_type="SCAN",
            entity_id=new_scan.id,
            summary=f"Completed {source_type.lower()} dependency scan {filename}",
            details={
                "filename": filename,
                "source_type": source_type,
                "project_id": project_id,
                "total_dependencies": scan_result["total_dependencies"],
                "scanned_dependencies": scan_result["scanned_dependencies"],
                "skipped_dependencies": scan_result["skipped_dependencies"],
                "failed_dependencies": scan_result["failed_dependencies"],
                "total_findings": scan_result.get("summary", {}).get("total", 0),
            },
        )

        db.commit()
        db.refresh(new_scan)

        return new_scan

    except Exception:
        db.rollback()
        raise
