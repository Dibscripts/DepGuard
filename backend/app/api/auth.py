from datetime import datetime, timedelta
import os

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.auth import (
    AuthContext,
    configured_admin_clerk_user_id,
    get_authenticated_user,
    get_current_user,
    require_admin,
    role_for_clerk_user,
)
from app.db.database import get_db
from app.models.identity import User, Workspace, WorkspaceDeletionRecord, WorkspaceInvitation, WorkspaceMembership
from app.models.project import Project
from app.models.scan import Scan
from app.models.settings import Settings
from app.services.audit_log import record_audit


router = APIRouter(prefix="/auth", tags=["Authentication and Access"])


class MemberCreate(BaseModel):
    clerk_user_id: str = Field(min_length=5, max_length=255)
    email: str | None = Field(default=None, max_length=320)


class WorkspaceInvitationCreate(BaseModel):
    email: str = Field(min_length=6, max_length=320)


class WorkspaceInvitationLink(BaseModel):
    clerk_invitation_id: str = Field(min_length=5, max_length=255)


class WorkspaceInvitationAccept(BaseModel):
    invitation_id: int = Field(gt=0)


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=4000)


class WorkspaceDeleteConfirmation(BaseModel):
    workspace_name: str = Field(min_length=1, max_length=100)


class MemberRoleUpdate(BaseModel):
    role: str


@router.get("/me")
def get_me(
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
    workspace_id: int | None = Header(default=None, alias="X-Workspace-ID"),
):
    is_platform_admin = role_for_clerk_user(user.clerk_user_id) == "ADMIN"
    membership_query = (
        db.query(WorkspaceMembership)
        .join(Workspace, Workspace.id == WorkspaceMembership.workspace_id)
        .filter(WorkspaceMembership.user_id == user.id)
        .filter(Workspace.deleted_at.is_(None))
        .order_by(WorkspaceMembership.id.asc())
    )
    if not is_platform_admin:
        membership_query = membership_query.filter(Workspace.archived_at.is_(None))
    memberships = membership_query.all()
    if is_platform_admin:
        accessible_workspaces = {
            workspace.id: workspace
            for workspace in db.query(Workspace).filter(
                Workspace.deleted_at.is_(None),
                (Workspace.owner_user_id.is_(None))
                | (Workspace.owner_user_id == user.id)
                | (Workspace.admin_access_granted_at.is_not(None)),
            ).all()
        }
    else:
        accessible_workspaces = {membership.workspace.id: membership.workspace for membership in memberships}
    active_membership = next(
        (item for item in memberships if item.workspace_id == workspace_id and item.workspace_id in accessible_workspaces),
        None,
    ) if workspace_id is not None else (
        next((item for item in memberships if item.workspace_id in accessible_workspaces), None)
        if len(memberships) == 1 else None
    )
    active_workspace_name = active_membership.workspace.name if active_membership else None
    active_role = role_for_clerk_user(user.clerk_user_id) if active_membership else None
    if workspace_id is not None and active_membership is None and is_platform_admin:
        admin_workspace = accessible_workspaces.get(workspace_id)
        if admin_workspace is not None:
            active_workspace_name = admin_workspace.name
            active_role = "ADMIN"
    if active_membership is None and workspace_id is None and user.personal_workspace_id is not None:
        active_membership = next(
            (item for item in memberships if item.workspace_id == user.personal_workspace_id),
            None,
        )
        if active_membership is not None:
            active_workspace_name = active_membership.workspace.name
            active_role = role_for_clerk_user(user.clerk_user_id)
    return {
        "user_id": user.id,
        "clerk_user_id": user.clerk_user_id,
        "workspace_id": active_membership.workspace_id if active_membership else workspace_id if active_role == "ADMIN" else None,
        "active_workspace_id": active_membership.workspace_id if active_membership else workspace_id if active_role == "ADMIN" else None,
        "active_workspace_name": active_workspace_name,
        "role": active_role,
        "active_workspace_is_owner": bool(
            (active_workspace := accessible_workspaces.get(workspace_id) if workspace_id is not None else (active_membership.workspace if active_membership else None))
            and active_workspace.owner_user_id == user.id
        ),
        "workspaces": [
            {
                "workspace_id": workspace.id,
                "workspace_name": workspace.name,
                "role": "ADMIN" if is_platform_admin else role_for_clerk_user(user.clerk_user_id),
            }
            for workspace in sorted(accessible_workspaces.values(), key=lambda item: (item.name.casefold(), item.id))
        ],
    }


@router.post("/workspaces", status_code=status.HTTP_201_CREATED)
def create_workspace(
    payload: WorkspaceCreate,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Workspace name cannot be empty.")

    workspace = Workspace(name=name, owner_user_id=user.id)
    db.add(workspace)
    db.flush()
    membership = WorkspaceMembership(
        workspace_id=workspace.id,
        user_id=user.id,
        role=role_for_clerk_user(user.clerk_user_id),
    )
    settings = Settings(
        workspace_id=workspace.id,
        workspace_name=name,
        workspace_description=payload.description.strip() if payload.description and payload.description.strip() else None,
        theme="system",
        max_file_size_mb=1,
        enable_npm=True,
        enable_pypi=True,
    )
    db.add_all([membership, settings])
    db.flush()
    record_audit(
        db,
        workspace_id=workspace.id,
        actor_user_id=user.id,
        action="WORKSPACE_CREATED",
        entity_type="WORKSPACE",
        entity_id=workspace.id,
        summary=f"Created workspace {name}",
        details={"name": name, "owner_user_id": user.id, "role": membership.role},
    )
    db.commit()
    return {
        "workspace_id": workspace.id,
        "workspace_name": workspace.name,
        "role": membership.role,
    }


@router.get("/admin/workspaces")
def list_managed_workspaces(
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    if user.clerk_user_id != configured_admin_clerk_user_id():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="DepGuard Admin access is required.")

    workspaces = db.query(Workspace).filter(
        Workspace.archived_at.is_(None),
        Workspace.deleted_at.is_(None),
    ).order_by(
        Workspace.owner_user_id.is_(None),
        Workspace.name.asc(),
        Workspace.id.asc(),
    ).all()
    owner_ids = {workspace.owner_user_id for workspace in workspaces if workspace.owner_user_id is not None}
    owners = {
        owner.id: owner
        for owner in db.query(User).filter(User.id.in_(owner_ids)).all()
    } if owner_ids else {}
    profiles_changed = False
    for owner in owners.values():
        profiles_changed = _sync_clerk_profile(owner) or profiles_changed
    if profiles_changed:
        db.commit()
    return [
        {
            "workspace_id": workspace.id,
            "workspace_name": workspace.name,
            "owner_user_id": workspace.owner_user_id,
            "owner_name": owners[workspace.owner_user_id].display_name if workspace.owner_user_id in owners else None,
            "owner_email": owners[workspace.owner_user_id].email if workspace.owner_user_id in owners else None,
            "owner_clerk_user_id": owners[workspace.owner_user_id].clerk_user_id if workspace.owner_user_id in owners else None,
            "is_personal": workspace.owner_user_id is not None,
            "can_delete": workspace.owner_user_id is None or workspace.owner_user_id == user.id,
            "can_access": workspace.owner_user_id in {None, user.id} or workspace.admin_access_granted_at is not None,
            "member_count": db.query(WorkspaceMembership.id).filter(
                WorkspaceMembership.workspace_id == workspace.id,
            ).count(),
            "created_at": workspace.created_at,
        }
        for workspace in workspaces
    ]


def _require_platform_admin(user: User) -> None:
    if user.clerk_user_id != configured_admin_clerk_user_id():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="DepGuard Admin access is required.")


def _get_workspace_for_admin_lifecycle(workspace_id: int, user: User, db: Session) -> Workspace:
    workspace = db.query(Workspace).filter(Workspace.id == workspace_id).with_for_update().first()
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found.")
    if workspace.owner_user_id is not None and workspace.owner_user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin deletion is limited to managed workspaces and the Admin’s own personal workspaces.",
        )
    return workspace


def _workspace_lifecycle_item(workspace: Workspace, db: Session, user: User) -> dict:
    owner = db.query(User).filter(User.id == workspace.owner_user_id).first() if workspace.owner_user_id else None
    if owner is not None:
        _sync_clerk_profile(owner)
        db.flush()
    return {
        "workspace_id": workspace.id,
        "workspace_name": workspace.name,
        "owner_user_id": workspace.owner_user_id,
        "owner_name": owner.display_name if owner else None,
        "owner_email": owner.email if owner else None,
        "owner_clerk_user_id": owner.clerk_user_id if owner else None,
        "is_personal": workspace.owner_user_id is not None,
        "can_delete": workspace.owner_user_id is None or workspace.owner_user_id == user.id,
        "can_access": workspace.owner_user_id in {None, user.id} or workspace.admin_access_granted_at is not None,
        "member_count": db.query(WorkspaceMembership.id).filter(WorkspaceMembership.workspace_id == workspace.id).count(),
        "created_at": workspace.created_at,
        "archived_at": workspace.archived_at,
        "deleted_at": workspace.deleted_at,
        "delete_after": workspace.delete_after,
        "permanent_delete_available": bool(workspace.delete_after and workspace.delete_after <= datetime.utcnow()),
    }


def _get_owned_personal_workspace(context: AuthContext, db: Session) -> Workspace:
    workspace = db.query(Workspace).filter(Workspace.id == context.workspace_id).first()
    if workspace is None or workspace.owner_user_id != context.user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner can manage personal workspace sharing.")
    if workspace.deleted_at is not None or workspace.archived_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Workspace sharing is unavailable while the workspace is archived or in Trash.")
    return workspace


@router.get("/workspace/admin-access")
def get_personal_workspace_admin_access(
    context: AuthContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    workspace = _get_owned_personal_workspace(context, db)
    admin_user = db.query(User).filter(User.clerk_user_id == configured_admin_clerk_user_id()).first()
    shared = workspace.admin_access_granted_at is not None
    return {"workspace_id": workspace.id, "shared_with_admin": shared}


@router.post("/workspace/admin-access")
def share_personal_workspace_with_admin(
    context: AuthContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    workspace = _get_owned_personal_workspace(context, db)
    admin_user = db.query(User).filter(User.clerk_user_id == configured_admin_clerk_user_id()).first()
    if admin_user is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The DepGuard Admin account is not available yet.")
    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.workspace_id == workspace.id,
        WorkspaceMembership.user_id == admin_user.id,
    ).first()
    if workspace.admin_access_granted_at is None:
        workspace.admin_access_granted_at = datetime.utcnow()
        if membership is None:
            db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=admin_user.id, role="ADMIN"))
        record_audit(db, workspace_id=workspace.id, actor_user_id=context.user.id, action="ADMIN_ACCESS_GRANTED", entity_type="WORKSPACE", entity_id=workspace.id, summary="Shared personal workspace access with the DepGuard Admin", details={"admin_user_id": admin_user.id})
        db.commit()
    return {"workspace_id": workspace.id, "shared_with_admin": True}


@router.delete("/workspace/admin-access", status_code=status.HTTP_204_NO_CONTENT)
def revoke_personal_workspace_admin_access(
    context: AuthContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    workspace = _get_owned_personal_workspace(context, db)
    was_shared = workspace.admin_access_granted_at is not None
    workspace.admin_access_granted_at = None
    admin_user = db.query(User).filter(User.clerk_user_id == configured_admin_clerk_user_id()).first()
    membership = None
    if admin_user is not None:
        membership = db.query(WorkspaceMembership).filter(
            WorkspaceMembership.workspace_id == workspace.id,
            WorkspaceMembership.user_id == admin_user.id,
        ).first()
    if membership is not None:
        db.delete(membership)
    if was_shared:
        record_audit(db, workspace_id=workspace.id, actor_user_id=context.user.id, action="ADMIN_ACCESS_REVOKED", entity_type="WORKSPACE", entity_id=workspace.id, summary="Revoked DepGuard Admin access to the personal workspace", details={"admin_user_id": admin_user.id if admin_user else None})
    if was_shared or membership is not None:
        db.commit()
    return None


@router.get("/admin/workspaces/archived")
def list_archived_workspaces(
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspaces = db.query(Workspace).filter(
        Workspace.archived_at.is_not(None),
        Workspace.deleted_at.is_(None),
    ).order_by(Workspace.archived_at.desc(), Workspace.id.desc()).all()
    return [_workspace_lifecycle_item(workspace, db, user) for workspace in workspaces]


@router.get("/admin/workspaces/trash")
def list_trashed_workspaces(
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspaces = db.query(Workspace).filter(
        Workspace.deleted_at.is_not(None),
    ).order_by(Workspace.deleted_at.desc(), Workspace.id.desc()).all()
    return [_workspace_lifecycle_item(workspace, db, user) for workspace in workspaces]


@router.get("/admin/workspaces/deletion-history")
def list_workspace_deletion_history(
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    rows = db.query(WorkspaceDeletionRecord).order_by(
        WorkspaceDeletionRecord.created_at.desc(), WorkspaceDeletionRecord.id.desc(),
    ).limit(100).all()
    return [
        {
            "id": row.id,
            "workspace_id": row.workspace_id,
            "workspace_name": row.workspace_name,
            "owner_user_id": row.owner_user_id,
            "owner_clerk_user_id": row.owner_clerk_user_id,
            "deleted_by_clerk_user_id": row.deleted_by_clerk_user_id,
            "project_count": row.project_count,
            "scan_count": row.scan_count,
            "member_count": row.member_count,
            "created_at": row.created_at,
        }
        for row in rows
    ]


@router.post("/admin/workspaces/{workspace_id}/archive")
def archive_workspace(
    workspace_id: int,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspace = _get_workspace_for_admin_lifecycle(workspace_id, user, db)
    if workspace.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Restore the workspace before archiving it.")
    if workspace.archived_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This workspace is already archived.")
    workspace.archived_at = datetime.utcnow()
    record_audit(db, workspace_id=workspace.id, actor_user_id=user.id, action="WORKSPACE_ARCHIVED", entity_type="WORKSPACE", entity_id=workspace.id, summary=f"Archived workspace {workspace.name}", details={"workspace_name": workspace.name})
    db.commit()
    return {"workspace_id": workspace.id, "status": "ARCHIVED", "archived_at": workspace.archived_at}


@router.post("/admin/workspaces/{workspace_id}/unarchive")
def unarchive_workspace(
    workspace_id: int,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspace = _get_workspace_for_admin_lifecycle(workspace_id, user, db)
    if workspace.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Restore the workspace from Trash first.")
    if workspace.archived_at is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This workspace is not archived.")
    workspace.archived_at = None
    record_audit(db, workspace_id=workspace.id, actor_user_id=user.id, action="WORKSPACE_UNARCHIVED", entity_type="WORKSPACE", entity_id=workspace.id, summary=f"Restored workspace {workspace.name} from archive", details={"workspace_name": workspace.name})
    db.commit()
    return {"workspace_id": workspace.id, "status": "ACTIVE"}


@router.post("/admin/workspaces/{workspace_id}/trash")
def trash_workspace(
    workspace_id: int,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspace = _get_workspace_for_admin_lifecycle(workspace_id, user, db)
    if workspace.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This workspace is already in Trash.")
    now = datetime.utcnow()
    if workspace.archived_at is None:
        workspace.archived_at = now
        record_audit(db, workspace_id=workspace.id, actor_user_id=user.id, action="WORKSPACE_ARCHIVED", entity_type="WORKSPACE", entity_id=workspace.id, summary=f"Archived workspace {workspace.name}", details={"workspace_name": workspace.name, "reason": "moved_to_trash"})
    workspace.deleted_at = now
    workspace.delete_after = now + timedelta(days=30)
    workspace.deleted_by_user_id = user.id
    record_audit(db, workspace_id=workspace.id, actor_user_id=user.id, action="WORKSPACE_TRASHED", entity_type="WORKSPACE", entity_id=workspace.id, summary=f"Moved workspace {workspace.name} to Trash", details={"workspace_name": workspace.name, "delete_after": workspace.delete_after.isoformat()})
    db.commit()
    return {"workspace_id": workspace.id, "status": "TRASHED", "delete_after": workspace.delete_after}


@router.post("/admin/workspaces/{workspace_id}/restore")
def restore_workspace(
    workspace_id: int,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspace = _get_workspace_for_admin_lifecycle(workspace_id, user, db)
    if workspace.deleted_at is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This workspace is not in Trash.")
    if workspace.delete_after and workspace.delete_after <= datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="The recovery period has ended. This workspace can no longer be restored.")
    workspace.deleted_at = None
    workspace.delete_after = None
    workspace.deleted_by_user_id = None
    record_audit(db, workspace_id=workspace.id, actor_user_id=user.id, action="WORKSPACE_RESTORED", entity_type="WORKSPACE", entity_id=workspace.id, summary=f"Restored workspace {workspace.name} from Trash", details={"workspace_name": workspace.name})
    db.commit()
    return {"workspace_id": workspace.id, "status": "ARCHIVED" if workspace.archived_at else "ACTIVE"}


@router.post("/admin/workspaces/{workspace_id}/permanent-delete")
def permanently_delete_workspace(
    workspace_id: int,
    payload: WorkspaceDeleteConfirmation,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    _require_platform_admin(user)
    workspace = _get_workspace_for_admin_lifecycle(workspace_id, user, db)
    if workspace.deleted_at is None or workspace.delete_after is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Move the archived workspace to Trash before permanent deletion.")
    if workspace.delete_after > datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="The 30-day recovery period has not ended.")
    if payload.workspace_name != workspace.name:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="The workspace name did not match. Nothing was deleted.")

    project_count = db.query(Project.id).filter(Project.workspace_id == workspace.id).count()
    scan_count = db.query(Scan.id).filter(Scan.workspace_id == workspace.id).count()
    member_count = db.query(WorkspaceMembership.id).filter(WorkspaceMembership.workspace_id == workspace.id).count()
    owner = db.query(User).filter(User.id == workspace.owner_user_id).first() if workspace.owner_user_id else None
    db.add(WorkspaceDeletionRecord(
        workspace_id=workspace.id,
        workspace_name=workspace.name,
        owner_user_id=workspace.owner_user_id,
        owner_clerk_user_id=owner.clerk_user_id if owner else None,
        deleted_by_user_id=user.id,
        deleted_by_clerk_user_id=user.clerk_user_id,
        project_count=project_count,
        scan_count=scan_count,
        member_count=member_count,
    ))
    db.delete(workspace)
    db.commit()
    return {"workspace_id": workspace_id, "status": "PERMANENTLY_DELETED", "project_count": project_count, "scan_count": scan_count, "member_count": member_count}


@router.post("/admin/workspaces", status_code=status.HTTP_201_CREATED)
def create_managed_workspace(
    payload: WorkspaceCreate,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    if user.clerk_user_id != configured_admin_clerk_user_id():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="DepGuard Admin access is required.")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Workspace name cannot be empty.")

    workspace = Workspace(name=name, owner_user_id=None)
    db.add(workspace)
    db.flush()
    db.add(Settings(
        workspace_id=workspace.id,
        workspace_name=name,
        workspace_description=payload.description.strip() if payload.description and payload.description.strip() else None,
        theme="system",
        max_file_size_mb=1,
        enable_npm=True,
        enable_pypi=True,
    ))
    record_audit(
        db,
        workspace_id=workspace.id,
        actor_user_id=user.id,
        action="WORKSPACE_CREATED",
        entity_type="WORKSPACE",
        entity_id=workspace.id,
        summary=f"Created managed workspace {name}",
        details={"name": name, "managed_by_user_id": user.id},
    )
    db.commit()
    return {
        "workspace_id": workspace.id,
        "workspace_name": workspace.name,
        "owner_user_id": None,
        "is_personal": False,
        "member_count": 0,
        "created_at": workspace.created_at,
    }


@router.get("/members")
def get_members(
    context: AuthContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(WorkspaceMembership).filter(WorkspaceMembership.workspace_id == context.workspace_id)
    if context.role != "ADMIN":
        query = query.filter(WorkspaceMembership.user_id == context.user.id)
    memberships = query.order_by(WorkspaceMembership.created_at.asc()).all()
    profiles_changed = False
    for membership in memberships:
        profiles_changed = _sync_clerk_profile(membership.user) or profiles_changed
    if profiles_changed:
        db.commit()
    return [
        {
            "membership_id": membership.id,
            "user_id": membership.user.id,
            "clerk_user_id": membership.user.clerk_user_id,
            "display_name": membership.user.display_name,
            "email": membership.user.email,
            "role": role_for_clerk_user(membership.user.clerk_user_id),
            "created_at": membership.created_at,
        }
        for membership in memberships
    ]


@router.post("/members", status_code=status.HTTP_201_CREATED)
def add_member(
    payload: MemberCreate,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.clerk_user_id == payload.clerk_user_id).first()
    if user is None:
        user = User(clerk_user_id=payload.clerk_user_id, email=payload.email.strip().lower() if payload.email else None)
        db.add(user)
        db.flush()
    elif payload.email:
        user.email = payload.email.strip().lower()

    existing = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.workspace_id == context.workspace_id,
        WorkspaceMembership.user_id == user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This user already belongs to the workspace.")

    membership = WorkspaceMembership(
        workspace_id=context.workspace_id,
        user_id=user.id,
        role=role_for_clerk_user(user.clerk_user_id),
    )
    db.add(membership)
    db.flush()
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="MEMBER_ADDED", entity_type="MEMBER", entity_id=membership.id, summary=f"Added workspace member {user.email or user.clerk_user_id}", details={"email": user.email, "role": "MEMBER"})
    db.commit()
    db.refresh(membership)
    return {"membership_id": membership.id, "clerk_user_id": user.clerk_user_id, "role": membership.role}


@router.get("/invitations")
def get_invitations(
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    expiring = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.workspace_id == context.workspace_id,
        WorkspaceInvitation.status == "PENDING",
        WorkspaceInvitation.expires_at <= datetime.utcnow(),
    ).all()
    for invitation in expiring:
        invitation.status = "EXPIRED"
        record_audit(db, workspace_id=context.workspace_id, actor_user_id=None, action="INVITATION_EXPIRED", entity_type="INVITATION", entity_id=invitation.id, summary=f"Invitation expired for {invitation.email}", details={"email": invitation.email})
    db.commit()
    invitations = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.workspace_id == context.workspace_id,
    ).order_by(WorkspaceInvitation.created_at.desc()).all()
    return [
        {
            "id": invitation.id,
            "email": invitation.email,
            "status": invitation.status,
            "created_at": invitation.created_at,
            "expires_at": invitation.expires_at,
            "accepted_at": invitation.accepted_at,
        }
        for invitation in invitations
    ]


@router.get("/invitations/authorize")
def authorize_invitation_management(context: AuthContext = Depends(require_admin)):
    return {"workspace_id": context.workspace_id, "role": context.role}


@router.post("/invitations", status_code=status.HTTP_201_CREATED)
def create_invitation_record(
    payload: WorkspaceInvitationCreate,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")

    workspace = db.query(Workspace).filter(Workspace.id == context.workspace_id).with_for_update().first()
    if workspace is None:
        raise HTTPException(status_code=404, detail="Workspace not found.")

    existing_pending = db.query(WorkspaceInvitation.id).filter(
        WorkspaceInvitation.workspace_id == context.workspace_id,
        WorkspaceInvitation.email == email,
        WorkspaceInvitation.status == "PENDING",
        WorkspaceInvitation.expires_at > datetime.utcnow(),
    ).first()
    if existing_pending:
        raise HTTPException(status_code=409, detail="A pending invitation already exists for this email.")

    invitation = WorkspaceInvitation(
        workspace_id=context.workspace_id,
        email=email,
        invited_by_user_id=context.user.id,
        status="PENDING",
        expires_at=datetime.utcnow() + timedelta(days=30),
    )
    db.add(invitation)
    db.flush()
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="INVITATION_CREATED", entity_type="INVITATION", entity_id=invitation.id, summary=f"Invited {email} to the workspace", details={"email": email, "role": "MEMBER", "expires_at": invitation.expires_at.isoformat()})
    db.commit()
    db.refresh(invitation)
    return {
        "id": invitation.id,
        "workspace_id": invitation.workspace_id,
        "email": invitation.email,
        "status": invitation.status,
        "expires_at": invitation.expires_at,
    }


@router.patch("/invitations/{invitation_id}/clerk")
def link_clerk_invitation(
    invitation_id: int,
    payload: WorkspaceInvitationLink,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    invitation = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.id == invitation_id,
        WorkspaceInvitation.workspace_id == context.workspace_id,
        WorkspaceInvitation.status == "PENDING",
    ).first()
    if invitation is None:
        raise HTTPException(status_code=404, detail="Pending workspace invitation not found.")
    previous_clerk_id = invitation.clerk_invitation_id
    invitation.clerk_invitation_id = payload.clerk_invitation_id
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="INVITATION_LINKED", entity_type="INVITATION", entity_id=invitation.id, summary=f"Linked Clerk invitation for {invitation.email}", details={"email": invitation.email, "had_previous_clerk_invitation": previous_clerk_id is not None})
    db.commit()
    return {"id": invitation.id, "status": invitation.status}


@router.post("/invitations/{invitation_id}/failed")
def fail_invitation(
    invitation_id: int,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    invitation = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.id == invitation_id,
        WorkspaceInvitation.workspace_id == context.workspace_id,
        WorkspaceInvitation.status == "PENDING",
    ).first()
    if invitation is None:
        raise HTTPException(status_code=404, detail="Pending workspace invitation not found.")
    invitation.status = "FAILED"
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="INVITATION_FAILED", entity_type="INVITATION", entity_id=invitation.id, summary=f"Invitation delivery failed for {invitation.email}", details={"email": invitation.email})
    db.commit()
    return {"id": invitation.id, "status": invitation.status}


@router.delete("/invitations/{invitation_id}")
def revoke_invitation(
    invitation_id: int,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    invitation = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.id == invitation_id,
        WorkspaceInvitation.workspace_id == context.workspace_id,
        WorkspaceInvitation.status == "PENDING",
    ).first()
    if invitation is None:
        raise HTTPException(status_code=404, detail="Pending workspace invitation not found.")
    invitation.status = "REVOKED"
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="INVITATION_REVOKED", entity_type="INVITATION", entity_id=invitation.id, summary=f"Revoked invitation for {invitation.email}", details={"email": invitation.email})
    db.commit()
    return {"id": invitation.id, "clerk_invitation_id": invitation.clerk_invitation_id, "status": invitation.status}


def _sync_clerk_profile(user: User) -> bool:
    """Fill missing profile fields from Clerk without blocking workspace access."""
    if user.display_name and user.email:
        return False
    secret_key = os.getenv("CLERK_SECRET_KEY")
    if not secret_key:
        return False
    try:
        response = httpx.get(
            f"https://api.clerk.com/v1/users/{user.clerk_user_id}",
            headers={"Authorization": f"Bearer {secret_key}", "Accept": "application/json"},
            timeout=5.0,
        )
        response.raise_for_status()
        clerk_user = response.json()
        if not isinstance(clerk_user, dict):
            return False
    except (httpx.HTTPError, ValueError):
        return False

    changed = False
    first_name = clerk_user.get("first_name")
    last_name = clerk_user.get("last_name")
    display_name = " ".join(
        part.strip()
        for part in (first_name, last_name)
        if isinstance(part, str) and part.strip()
    )
    if not display_name:
        username = clerk_user.get("username")
        display_name = username.strip() if isinstance(username, str) else ""

    email_addresses = clerk_user.get("email_addresses")
    if not isinstance(email_addresses, list):
        email_addresses = []
    verified_emails = [
        item.get("email_address", "").strip().lower()
        for item in email_addresses
        if isinstance(item, dict)
        and isinstance(item.get("verification"), dict)
        and item["verification"].get("status") == "verified"
        and isinstance(item.get("email_address"), str)
        and item.get("email_address", "").strip()
    ]
    primary_email_id = clerk_user.get("primary_email_address_id")
    primary_email = next(
        (
            item.get("email_address", "").strip().lower()
            for item in email_addresses
            if isinstance(item, dict)
            and item.get("id") == primary_email_id
            and item.get("email_address", "").strip().lower() in verified_emails
        ),
        verified_emails[0] if verified_emails else None,
    )
    if primary_email and not user.email:
        user.email = primary_email[:320]
        changed = True
    if not display_name and (user.email or primary_email):
        display_name = user.email or primary_email or ""
    if display_name and not user.display_name:
        user.display_name = display_name[:255]
        changed = True
    return changed


def _get_verified_clerk_emails(clerk_user_id: str) -> set[str]:
    secret_key = os.getenv("CLERK_SECRET_KEY")
    if not secret_key:
        raise HTTPException(status_code=503, detail="Invitation acceptance is not configured on the API.")
    try:
        response = httpx.get(
            f"https://api.clerk.com/v1/users/{clerk_user_id}",
            headers={"Authorization": f"Bearer {secret_key}", "Accept": "application/json"},
            timeout=8.0,
        )
        response.raise_for_status()
        clerk_user = response.json()
    except httpx.HTTPError as error:
        raise HTTPException(status_code=503, detail="Clerk account verification is temporarily unavailable.") from error

    return {
        item.get("email_address", "").strip().lower()
        for item in clerk_user.get("email_addresses", [])
        if (item.get("verification") or {}).get("status") == "verified" and item.get("email_address")
    }


@router.post("/invitations/accept")
def accept_invitation(
    payload: WorkspaceInvitationAccept,
    user: User = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    invitation = db.query(WorkspaceInvitation).filter(
        WorkspaceInvitation.id == payload.invitation_id,
    ).with_for_update().first()
    if invitation is None:
        raise HTTPException(status_code=404, detail="Workspace invitation not found.")
    if invitation.status == "ACCEPTED" and invitation.accepted_by_user_id == user.id:
        return {"workspace_id": invitation.workspace_id, "status": invitation.status}
    if invitation.status != "PENDING":
        raise HTTPException(status_code=409, detail="This workspace invitation is no longer active.")
    if invitation.expires_at <= datetime.utcnow():
        invitation.status = "EXPIRED"
        db.commit()
        raise HTTPException(status_code=410, detail="This workspace invitation has expired.")

    verified_emails = _get_verified_clerk_emails(user.clerk_user_id)
    if invitation.email not in verified_emails:
        raise HTTPException(status_code=403, detail="Sign in with the verified email address that received this invitation.")

    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.workspace_id == invitation.workspace_id,
        WorkspaceMembership.user_id == user.id,
    ).first()
    if membership is None:
        db.add(WorkspaceMembership(
            workspace_id=invitation.workspace_id,
            user_id=user.id,
            role=role_for_clerk_user(user.clerk_user_id),
        ))
    elif membership.role != role_for_clerk_user(user.clerk_user_id):
        membership.role = role_for_clerk_user(user.clerk_user_id)
    user.email = invitation.email
    invitation.status = "ACCEPTED"
    invitation.accepted_by_user_id = user.id
    invitation.accepted_at = datetime.utcnow()
    record_audit(db, workspace_id=invitation.workspace_id, actor_user_id=user.id, action="INVITATION_ACCEPTED", entity_type="INVITATION", entity_id=invitation.id, summary=f"{invitation.email} accepted a workspace invitation", details={"email": invitation.email, "role": role_for_clerk_user(user.clerk_user_id)})
    db.commit()
    return {"workspace_id": invitation.workspace_id, "status": invitation.status}


@router.patch("/members/{membership_id}")
def update_member_role(
    membership_id: int,
    payload: MemberRoleUpdate,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    role = payload.role.upper()
    if role not in {"ADMIN", "MEMBER"}:
        raise HTTPException(status_code=422, detail="Role must be ADMIN or MEMBER.")

    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.id == membership_id,
        WorkspaceMembership.workspace_id == context.workspace_id,
    ).first()
    if membership is None:
        raise HTTPException(status_code=404, detail="Workspace member not found.")
    expected_role = role_for_clerk_user(membership.user.clerk_user_id)
    if role != expected_role:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Admin access is reserved for the configured DepGuard Admin account.",
        )
    if membership.role == role:
        return {"membership_id": membership.id, "role": membership.role}

    if membership.role == "ADMIN" and role != "ADMIN":
        admins = db.query(WorkspaceMembership).filter(
            WorkspaceMembership.workspace_id == context.workspace_id,
            WorkspaceMembership.role == "ADMIN",
        ).count()
        if admins <= 1:
            raise HTTPException(status_code=409, detail="The workspace must keep at least one Admin.")

    previous_role = membership.role
    membership.role = role
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="MEMBER_ROLE_CHANGED", entity_type="MEMBER", entity_id=membership.id, summary=f"Changed {membership.user.email or membership.user.clerk_user_id} from {previous_role} to {role}", details={"email": membership.user.email, "before": {"role": previous_role}, "after": {"role": role}})
    db.commit()
    return {"membership_id": membership.id, "role": membership.role}


@router.delete("/members/{membership_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(
    membership_id: int,
    context: AuthContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.id == membership_id,
        WorkspaceMembership.workspace_id == context.workspace_id,
    ).first()
    if membership is None:
        raise HTTPException(status_code=404, detail="Workspace member not found.")
    if membership.user.personal_workspace_id == membership.workspace_id:
        raise HTTPException(status_code=409, detail="A user's personal workspace cannot be removed from their account.")
    if role_for_clerk_user(membership.user.clerk_user_id) == "ADMIN":
        admins = db.query(WorkspaceMembership).filter(
            WorkspaceMembership.workspace_id == context.workspace_id,
            WorkspaceMembership.role == "ADMIN",
        ).count()
        if admins <= 1:
            raise HTTPException(status_code=409, detail="The workspace must keep at least one Admin.")
    removed_email = membership.user.email
    removed_clerk_user_id = membership.user.clerk_user_id
    removed_role = membership.role
    record_audit(db, workspace_id=context.workspace_id, actor_user_id=context.user.id, action="MEMBER_REMOVED", entity_type="MEMBER", entity_id=membership.id, summary=f"Removed {removed_email or removed_clerk_user_id} from the workspace", details={"email": removed_email, "role": removed_role})
    db.delete(membership)
    db.commit()
