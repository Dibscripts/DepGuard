
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.auth import AuthContext, get_accessible_project, get_current_user
from app.models.project import Project
from app.models.scan import Scan, ScanDependency
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate
from app.services.scan_comparison import compare_scans
from app.services.audit_log import record_audit

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post("/", response_model=ProjectResponse, status_code=201)
@router.post("", response_model=ProjectResponse, status_code=201, include_in_schema=False)
def create_project(
    project: ProjectCreate,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    new_project = Project(
        name=project.name,
        description=project.description,
        repository_url=project.repository_url,
        workspace_id=context.workspace_id,
        owner_user_id=context.user.id,
    )

    db.add(new_project)
    db.flush()
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="PROJECT_CREATED", entity_type="PROJECT", entity_id=new_project.id, summary=f"Created project {new_project.name}", details={"name": new_project.name})
    db.commit()
    db.refresh(new_project)

    return new_project


@router.get("/", response_model=list[ProjectResponse])
@router.get("", response_model=list[ProjectResponse], include_in_schema=False)
def get_projects(
    include_archived: bool = False,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    query = db.query(Project).filter(Project.workspace_id == context.workspace_id)
    if context.role != "ADMIN":
        query = query.filter(Project.owner_user_id == context.user.id)

    if not include_archived:
        query = query.filter(Project.is_archived.is_(False))

    return query.order_by(Project.created_at.desc()).all()


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    return get_accessible_project(db, project_id, context)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    updated_data: ProjectUpdate,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    data = updated_data.model_dump(exclude_unset=True)
    audited_fields = {key: getattr(project, key) for key in data if key in {"name", "is_archived"}}
    description_changed = "description" in data and data["description"] != project.description

    for key, value in data.items():
        setattr(project, key, value)

    after = {key: getattr(project, key) for key in audited_fields}
    changed = {key: {"before": audited_fields[key], "after": after[key]} for key in audited_fields if audited_fields[key] != after[key]}
    if changed or description_changed:
        record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="PROJECT_UPDATED", entity_type="PROJECT", entity_id=project.id, summary=f"Updated project {project.name}", details={"changes": changed, "description_changed": description_changed})

    db.commit()
    db.refresh(project)

    return project


@router.patch("/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    if project.is_archived:
        return project
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="PROJECT_ARCHIVED", entity_type="PROJECT", entity_id=project.id, summary=f"Archived project {project.name}", details={"before": {"is_archived": False}, "after": {"is_archived": True}})
    project.is_archived = True

    db.commit()
    db.refresh(project)

    return project


@router.patch("/{project_id}/restore", response_model=ProjectResponse)
def restore_project(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    if not project.is_archived:
        return project
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="PROJECT_RESTORED", entity_type="PROJECT", entity_id=project.id, summary=f"Restored project {project.name}", details={"before": {"is_archived": True}, "after": {"is_archived": False}})
    project.is_archived = False

    db.commit()
    db.refresh(project)

    return project


@router.delete("/{project_id}", status_code=204)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="PROJECT_DELETED", entity_type="PROJECT", entity_id=project.id, summary=f"Deleted project {project.name}", details={"name": project.name})
    db.delete(project)
    db.commit()


@router.get("/{project_id}/summary")
def get_project_summary(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    total_scans = db.query(func.count(Scan.id)).filter(
        Scan.project_id == project_id,
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_(None),
    ).scalar()

    latest_scan = (
        db.query(Scan)
        .filter(Scan.project_id == project_id, Scan.workspace_id == context.workspace_id, Scan.deleted_at.is_(None))
        .order_by(Scan.created_at.desc(), Scan.id.desc())
        .first()
    )

    latest_completed_scan = (
        db.query(Scan)
        .filter(
            Scan.project_id == project_id,
            Scan.workspace_id == context.workspace_id,
            Scan.deleted_at.is_(None),
            Scan.status == "COMPLETED"
        )
        .order_by(Scan.created_at.desc(), Scan.id.desc())
        .first()
    )

    latest_completed_scan_data = None

    if latest_completed_scan:
        latest_completed_scan_data = {
            "id": latest_completed_scan.id,
            "total_dependencies": latest_completed_scan.total_dependencies,
            "scanned_dependencies": latest_completed_scan.scanned_dependencies,
            "skipped_dependencies": latest_completed_scan.skipped_dependencies,
            "failed_dependencies": latest_completed_scan.failed_dependencies,
            "vulnerability_summary": latest_completed_scan.vulnerability_summary
        }

    return {
        "project": ProjectResponse.model_validate(project),
        "total_scans": total_scans,
        "last_scanned_at": latest_scan.created_at if latest_scan else None,
        "latest_scan": {
            "id": latest_scan.id,
            "status": latest_scan.status,
            "created_at": latest_scan.created_at
        } if latest_scan else None,
        "latest_completed_scan": latest_completed_scan_data
    }


@router.get("/{project_id}/scans")
def get_project_scans(
    project_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    scans = (
        db.query(Scan)
        .filter(Scan.project_id == project_id, Scan.workspace_id == context.workspace_id, Scan.deleted_at.is_(None))
        .order_by(Scan.created_at.desc(), Scan.id.desc())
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


@router.get("/{project_id}/risk-trend")
def get_project_risk_trend(
    project_id: int,
    limit: int = 12,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)

    limit = min(max(limit, 2), 50)
    scans = (
        db.query(Scan)
        .filter(Scan.project_id == project_id, Scan.workspace_id == context.workspace_id, Scan.deleted_at.is_(None), Scan.status == "COMPLETED")
        .order_by(Scan.created_at.desc(), Scan.id.desc())
        .limit(limit)
        .all()
    )
    if not scans:
        return []

    scan_ids = [scan.id for scan in scans]
    dependencies = db.query(ScanDependency).filter(
        ScanDependency.scan_id.in_(scan_ids)
    ).all()
    dependencies_by_scan = {scan_id: [] for scan_id in scan_ids}
    for dependency in dependencies:
        dependencies_by_scan[dependency.scan_id].append(dependency)

    points = []
    for scan in reversed(scans):
        summary = scan.vulnerability_summary or {}
        normalized_summary = {
            str(key).lower(): int(value or 0)
            for key, value in summary.items()
        }
        scan_dependencies = dependencies_by_scan[scan.id]
        findings = normalized_summary.get("total")
        if findings is None:
            findings = sum(normalized_summary.get(level, 0) for level in ("critical", "high", "medium", "low", "unknown"))

        points.append({
            "scan_id": scan.id,
            "created_at": scan.created_at,
            "total_dependencies": scan.total_dependencies,
            "vulnerable_dependencies": sum(bool(item.vulnerable) for item in scan_dependencies),
            "findings": findings,
            "critical": normalized_summary.get("critical", 0),
            "high": normalized_summary.get("high", 0),
            "medium": normalized_summary.get("medium", 0),
            "low": normalized_summary.get("low", 0),
            "outdated_dependencies": sum(item.outdated_status == "OUTDATED" for item in scan_dependencies),
        })
    return points


@router.get("/{project_id}/compare")
def compare_project_scans(
    project_id: int,
    base_scan_id: int,
    target_scan_id: int,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    project = get_accessible_project(db, project_id, context)
    if base_scan_id == target_scan_id:
        raise HTTPException(status_code=400, detail="Choose two different scans to compare")

    scans = db.query(Scan).filter(
        Scan.project_id == project_id,
        Scan.workspace_id == context.workspace_id,
        Scan.deleted_at.is_(None),
        Scan.id.in_([base_scan_id, target_scan_id]),
    ).all()
    scans_by_id = {scan.id: scan for scan in scans}
    base_scan = scans_by_id.get(base_scan_id)
    target_scan = scans_by_id.get(target_scan_id)
    if base_scan is None or target_scan is None:
        raise HTTPException(status_code=404, detail="Both scans must belong to this project")
    if base_scan.status.upper() != "COMPLETED" or target_scan.status.upper() != "COMPLETED":
        raise HTTPException(status_code=409, detail="Only completed scans can be compared")

    return compare_scans(base_scan, target_scan)
