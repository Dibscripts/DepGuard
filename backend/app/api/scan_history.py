
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.scan import Scan

router = APIRouter(
    prefix="/scan-history",
    tags=["Scan History"]
)


# Get all scan history
@router.get("/")
def get_scan_history(db: Session = Depends(get_db)):
    scans = (
        db.query(Scan)
        .order_by(Scan.created_at.desc())
        .all()
    )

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


# Get individual scan details
@router.get("/{scan_id}")
def get_scan_details(
    scan_id: int,
    db: Session = Depends(get_db)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id
    ).first()

    if scan is None:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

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
    db: Session = Depends(get_db)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id
    ).first()

    if scan is None:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    db.delete(scan)
    db.commit()

    return {
        "status": "success",
        "message": f"Scan {scan_id} deleted successfully.",
        "deleted_scan_id": scan_id
    }


# Delete all scan history
@router.delete("/")
def delete_all_scans(
    db: Session = Depends(get_db)
):
    scans = db.query(Scan).all()
    deleted_count = len(scans)

    try:
        for scan in scans:
            db.delete(scan)

        db.commit()

        return {
            "status": "success",
            "message": "All scan history deleted successfully.",
            "deleted_count": deleted_count
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete scan history."
        )
