
import json
from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.auth import AuthContext, get_accessible_scan, get_current_user, require_admin
from app.models.scan import Scan
from app.models.project import Project
from app.services.sbom_service import build_cyclonedx, build_spdx
from app.services.audit_log import record_audit

RESTORE_WINDOW_DAYS = 30


class ScanCleanupRequest(BaseModel):
    scan_ids: list[int] = Field(min_length=1, max_length=100)

router = APIRouter(
    prefix="/scan-history",
    tags=["Scan History"]
)


@router.get("/{scan_id}/sbom/{sbom_format}")
def download_scan_sbom(
    scan_id: int,
    sbom_format: str,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    scan = get_accessible_scan(db, scan_id, context)
    if scan.status.upper() != "COMPLETED":
        raise HTTPException(status_code=409, detail="SBOM export requires a completed scan")

    format_name = sbom_format.lower()
    if format_name == "cyclonedx":
        document = build_cyclonedx(scan)
        filename = f"depguard-scan-{scan.id}.cdx.json"
    elif format_name == "spdx":
        document = build_spdx(scan)
        filename = f"depguard-scan-{scan.id}.spdx.json"
    else:
        raise HTTPException(status_code=404, detail="Unsupported SBOM format")

    return Response(
        content=json.dumps(document, indent=2, ensure_ascii=False),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# Get all scan history
@router.get("/")
def get_scan_history(
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    query = db.query(Scan).filter(
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_(None),
    )
    if context.role != "ADMIN":
        query = query.filter(or_(
            Scan.created_by_user_id == context.user.id,
            Scan.project.has(Project.owner_user_id == context.user.id),
        ))
    scans = query.order_by(Scan.created_at.desc()).all()

    return [
        {
            "id": scan.id,
            "filename": scan.filename,
            "source_type": scan.source_type,
            "repository_url": scan.repository_url,
            "repository_branch": scan.repository_branch,
            "status": scan.status,
            "total_dependencies": scan.total_dependencies,
            "scanned_dependencies": scan.scanned_dependencies,
            "skipped_dependencies": scan.skipped_dependencies,
            "failed_dependencies": scan.failed_dependencies,
            "vulnerability_summary": scan.vulnerability_summary,
            "created_at": scan.created_at
        }
        for scan in scans
    ]


@router.get("/cleanup/candidates")
def get_cleanup_candidates(
    project_id: int | None = None,
    status: str | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
    offset: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(require_admin),
):
    if offset < 0 or limit < 1 or limit > 100:
        raise HTTPException(status_code=422, detail="Use a result limit between 1 and 100 and a non-negative offset.")
    if project_id is not None and project_id <= 0:
        raise HTTPException(status_code=422, detail="Project ID must be positive.")
    if from_date and to_date and from_date > to_date:
        raise HTTPException(status_code=422, detail="The start date must be before the end date.")

    query = db.query(Scan, Project.name.label("project_name")).outerjoin(
        Project,
        (Project.id == Scan.project_id) & (Project.workspace_id == Scan.workspace_id),
    ).filter(Scan.workspace_id == context.workspace_id, Scan.deleted_at.is_(None))
    if project_id is not None:
        query = query.filter(Scan.project_id == project_id)
    if status:
        query = query.filter(func.upper(Scan.status) == status.strip().upper())
    if from_date:
        query = query.filter(Scan.created_at >= datetime.combine(from_date, time.min))
    if to_date:
        query = query.filter(Scan.created_at < datetime.combine(to_date + timedelta(days=1), time.min))

    total = query.count()
    rows = query.order_by(Scan.created_at.desc(), Scan.id.desc()).offset(offset).limit(limit).all()
    return {
        "items": [
            {
                "id": scan.id,
                "filename": scan.filename,
                "source_type": scan.source_type,
                "status": scan.status,
                "created_at": scan.created_at,
                "total_dependencies": scan.total_dependencies,
                "vulnerability_summary": scan.vulnerability_summary,
                "project_id": scan.project_id,
                "project_name": project_name,
            }
            for scan, project_name in rows
        ],
        "total": total,
        "offset": offset,
        "limit": limit,
    }


@router.get("/trash")
def get_scan_trash(
    offset: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    if offset < 0 or limit < 1 or limit > 100:
        raise HTTPException(status_code=422, detail="Use a result limit between 1 and 100 and a non-negative offset.")
    query = db.query(Scan, Project.name.label("project_name")).outerjoin(
        Project,
        (Project.id == Scan.project_id) & (Project.workspace_id == Scan.workspace_id),
    ).filter(Scan.workspace_id == context.workspace_id, Scan.deleted_at.is_not(None))
    if context.role != "ADMIN":
        query = query.filter(or_(
            Scan.created_by_user_id == context.user.id,
            Scan.project.has(Project.owner_user_id == context.user.id),
        ))
    total = query.count()
    rows = query.order_by(Scan.deleted_at.desc(), Scan.id.desc()).offset(offset).limit(limit).all()
    return {
        "items": [
            {
                "id": scan.id,
                "filename": scan.filename,
                "source_type": scan.source_type,
                "status": scan.status,
                "created_at": scan.created_at,
                "deleted_at": scan.deleted_at,
                "restore_until": scan.deleted_at + timedelta(days=RESTORE_WINDOW_DAYS),
                "can_restore": datetime.utcnow() <= scan.deleted_at + timedelta(days=RESTORE_WINDOW_DAYS),
                "total_dependencies": scan.total_dependencies,
                "project_id": scan.project_id,
                "project_name": project_name,
            }
            for scan, project_name in rows
        ],
        "total": total,
        "offset": offset,
        "limit": limit,
    }


# Get individual scan details
@router.get("/{scan_id}")
def get_scan_details(
    scan_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    scan = get_accessible_scan(db, scan_id, context)

    return {
        "id": scan.id,
        "filename": scan.filename,
        "source_type": scan.source_type,
        "repository_url": scan.repository_url,
        "repository_branch": scan.repository_branch,
        "status": scan.status,
        "total_dependencies": scan.total_dependencies,
        "scanned_dependencies": scan.scanned_dependencies,
        "skipped_dependencies": scan.skipped_dependencies,
        "failed_dependencies": scan.failed_dependencies,
        "vulnerability_summary": scan.vulnerability_summary,
        "created_at": scan.created_at,

        "dependencies": [
            {
                "id": dependency.id,
                "package_name": dependency.package_name,
                "ecosystem": dependency.ecosystem,
                "declared_version": dependency.declared_version,
                "dependency_type": dependency.dependency_type,
                "scan_status": dependency.scan_status,
                "vulnerable": dependency.vulnerable,
                "total_vulnerabilities": dependency.total_vulnerabilities,
                "license": dependency.license,
                "license_category": dependency.license_category,
                "license_status": dependency.license_status,
                "outdated_status": dependency.outdated_status,
                "latest_version": dependency.latest_version,

                "findings": [
                    {
                        "vulnerability_id": finding.vulnerability_id,
                        "summary": finding.summary,
                        "severity": finding.severity,
                        "aliases": finding.aliases,
                        "affected_versions": finding.affected_versions,
                        "references": finding.advisory_references
                    }
                    for finding in dependency.findings
                ]
            }
            for dependency in scan.dependencies
        ]
    }


# Delete an individual scan
@router.delete("/{scan_id}")
def delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    scan = get_accessible_scan(db, scan_id, context)

    deleted_at = datetime.utcnow()
    scan.deleted_at = deleted_at
    scan.deleted_by_user_id = context.user.id
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCAN_TRASHED", entity_type="SCAN", entity_id=scan.id, summary=f"Moved scan {scan.filename} to trash", details={"filename": scan.filename, "source_type": scan.source_type, "project_id": scan.project_id, "restore_until": (deleted_at + timedelta(days=RESTORE_WINDOW_DAYS)).isoformat()})
    db.commit()

    return {
        "status": "success",
        "message": f"Scan {scan_id} moved to trash.",
        "deleted_scan_id": scan_id,
        "restore_until": scan.deleted_at + timedelta(days=RESTORE_WINDOW_DAYS),
    }


# Delete all scan history
@router.delete("/")
def delete_all_scans(
    db: Session = Depends(get_db),
    context: AuthContext = Depends(require_admin),
):
    scans = db.query(Scan).filter(
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_(None),
    ).all()
    deleted_count = len(scans)

    try:
        if deleted_count:
            deleted_at = datetime.utcnow()
            record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCANS_BULK_TRASHED", entity_type="SCAN", entity_id=None, summary=f"Moved {deleted_count} workspace scans to trash", details={"deleted_count": deleted_count, "restore_until": (deleted_at + timedelta(days=RESTORE_WINDOW_DAYS)).isoformat()})
        for scan in scans:
            scan.deleted_at = deleted_at
            scan.deleted_by_user_id = context.user.id

        db.commit()

        return {
            "status": "success",
            "message": "All active scan history moved to trash.",
            "deleted_count": deleted_count
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete scan history."
        )


@router.post("/cleanup")
def move_selected_scans_to_trash(
    payload: ScanCleanupRequest,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(require_admin),
):
    scan_ids = list(dict.fromkeys(payload.scan_ids))
    if len(scan_ids) != len(payload.scan_ids):
        raise HTTPException(status_code=422, detail="Remove duplicate scan IDs before continuing.")
    scans = db.query(Scan).filter(
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_(None),
        Scan.id.in_(scan_ids),
    ).all()
    if len(scans) != len(scan_ids):
        raise HTTPException(status_code=404, detail="One or more scans were not found in this workspace or are already in trash.")

    deleted_at = datetime.utcnow()
    restore_until = deleted_at + timedelta(days=RESTORE_WINDOW_DAYS)
    for scan in scans:
        scan.deleted_at = deleted_at
        scan.deleted_by_user_id = context.user.id
        record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCAN_TRASHED", entity_type="SCAN", entity_id=scan.id, summary=f"Moved scan {scan.filename} to trash", details={"filename": scan.filename, "source_type": scan.source_type, "project_id": scan.project_id, "restore_until": restore_until.isoformat()})
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCANS_BULK_TRASHED", entity_type="SCAN", entity_id=None, summary=f"Moved {len(scans)} selected scans to trash", details={"deleted_count": len(scans), "restore_until": restore_until.isoformat()})
    db.commit()
    return {"status": "success", "deleted_count": len(scans), "restore_until": restore_until}


@router.post("/{scan_id}/restore")
def restore_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    scan = get_accessible_scan(db, scan_id, context, include_deleted=True)
    if scan.deleted_at is None:
        raise HTTPException(status_code=409, detail="This scan is not in trash.")
    restore_until = scan.deleted_at + timedelta(days=RESTORE_WINDOW_DAYS)
    if datetime.utcnow() > restore_until:
        raise HTTPException(status_code=410, detail="The 30-day restore period has ended. Ask a workspace Admin to permanently remove the scan.")
    previous_deleted_at = scan.deleted_at
    scan.deleted_at = None
    scan.deleted_by_user_id = None
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCAN_RESTORED", entity_type="SCAN", entity_id=scan.id, summary=f"Restored scan {scan.filename} from trash", details={"filename": scan.filename, "previously_deleted_at": previous_deleted_at.isoformat()})
    db.commit()
    return {"status": "success", "restored_scan_id": scan.id}


@router.delete("/{scan_id}/permanent")
def permanently_delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(require_admin),
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_not(None),
    ).first()
    if scan is None:
        raise HTTPException(status_code=404, detail="Trashed scan not found.")
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="SCAN_PERMANENTLY_DELETED", entity_type="SCAN", entity_id=scan.id, summary=f"Permanently deleted scan {scan.filename}", details={"filename": scan.filename, "source_type": scan.source_type, "project_id": scan.project_id})
    db.delete(scan)
    db.commit()
    return {"status": "success", "permanently_deleted_scan_id": scan_id}
