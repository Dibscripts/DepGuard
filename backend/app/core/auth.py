from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path

import jwt
from dotenv import dotenv_values, load_dotenv
from fastapi import Depends, Header, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientConnectionError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.identity import User, Workspace, WorkspaceMembership
from app.models.settings import Settings
from app.services.audit_log import record_audit


bearer_scheme = HTTPBearer(auto_error=False)

# Load the backend's own configuration independent of the process working
# directory (for example when Uvicorn is launched from the repository root).
_backend_env_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(_backend_env_path)
if not os.getenv("INITIAL_ADMIN_CLERK_USER_ID", "").strip():
    _admin_id_from_file = dotenv_values(_backend_env_path).get("INITIAL_ADMIN_CLERK_USER_ID")
    if isinstance(_admin_id_from_file, str) and _admin_id_from_file.strip():
        os.environ["INITIAL_ADMIN_CLERK_USER_ID"] = _admin_id_from_file.strip()


def configured_admin_clerk_user_id() -> str:
    clerk_user_id = os.getenv("INITIAL_ADMIN_CLERK_USER_ID", "").strip()
    if not clerk_user_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The DepGuard Admin account is not configured.",
        )
    return clerk_user_id


def role_for_clerk_user(clerk_user_id: str) -> str:
    return "ADMIN" if clerk_user_id == configured_admin_clerk_user_id() else "MEMBER"


@lru_cache(maxsize=2)
def _jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True)


@dataclass(frozen=True)
class AuthContext:
    user: User
    workspace_id: int
    role: str


def _decode_clerk_token(token: str) -> dict:
    jwks_url = os.getenv("CLERK_JWKS_URL")
    issuer = os.getenv("CLERK_ISSUER")
    if not jwks_url or not issuer:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured on the API.",
        )

    try:
        signing_key = _jwks_client(jwks_url).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=issuer,
            options={"require": ["sub", "exp", "iat", "iss"]},
            leeway=30,
        )
    except PyJWKClientConnectionError as error:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Authentication keys are temporarily unavailable.") from error
    except jwt.PyJWTError as error:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.") from error
    except Exception as error:
        # Network/JWKS failures are service errors, not proof of a bad token.
        if isinstance(error, (TimeoutError, ConnectionError, OSError)):
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Authentication keys are temporarily unavailable.") from error
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session.") from error

    authorized_parties = {
        item.strip()
        for item in os.getenv("CLERK_AUTHORIZED_PARTIES", "").split(",")
        if item.strip()
    }
    if not authorized_parties:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Authorized Clerk application origins are not configured.")
    if claims.get("azp") not in authorized_parties:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session origin is not authorized.")
    return claims


def get_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to continue.", headers={"WWW-Authenticate": "Bearer"})

    claims = _decode_clerk_token(credentials.credentials)
    clerk_user_id = claims["sub"]
    user = db.query(User).filter(User.clerk_user_id == clerk_user_id).first()
    if user is None:
        user = User(clerk_user_id=clerk_user_id)
        db.add(user)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            user = db.query(User).filter(User.clerk_user_id == clerk_user_id).first()
            if user is None:
                raise
        db.refresh(user)

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This DepGuard account is disabled.")

    # Every account gets its own personal workspace once. Membership in other
    # workspaces is created only by an explicit add or accepted invitation.
    user = db.query(User).filter(User.id == user.id).with_for_update().first()
    if user.personal_workspace_id is None:
        workspace = Workspace(name="Personal workspace", owner_user_id=user.id)
        db.add(workspace)
        db.flush()
        user.personal_workspace_id = workspace.id
        db.add(WorkspaceMembership(
            workspace_id=workspace.id,
            user_id=user.id,
            role=role_for_clerk_user(user.clerk_user_id),
        ))
        db.add(Settings(
            workspace_id=workspace.id,
            workspace_name=workspace.name,
            theme="system",
            max_file_size_mb=1,
            enable_npm=True,
            enable_pypi=True,
        ))
        record_audit(
            db,
            workspace_id=workspace.id,
            actor_user_id=user.id,
            action="PERSONAL_WORKSPACE_CREATED",
            entity_type="WORKSPACE",
            entity_id=workspace.id,
            summary="Created personal workspace",
            details={"workspace_name": workspace.name},
        )
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            user = db.query(User).filter(User.clerk_user_id == clerk_user_id).first()
            if user is None or user.personal_workspace_id is None:
                raise
        db.refresh(user)

    return user


def get_current_user(
    request: Request,
    user: User = Depends(get_authenticated_user),
    workspace_id: int | None = Header(default=None, alias="X-Workspace-ID"),
    db: Session = Depends(get_db),
) -> AuthContext:
    memberships = (
        db.query(WorkspaceMembership)
        .filter(WorkspaceMembership.user_id == user.id)
        .order_by(WorkspaceMembership.id.asc())
        .all()
    )
    if not memberships and role_for_clerk_user(user.clerk_user_id) != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account does not belong to a DepGuard workspace. Ask a workspace Admin for access.",
        )

    if role_for_clerk_user(user.clerk_user_id) == "ADMIN" and workspace_id is not None:
        target_workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
        if target_workspace is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found.")
        if target_workspace.owner_user_id not in {None, user.id} and target_workspace.admin_access_granted_at is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This personal workspace is private. Its owner must explicitly share access with the Admin.",
            )
        if target_workspace.deleted_at is not None:
            raise HTTPException(status_code=status.HTTP_410_GONE, detail="This workspace is in Trash and cannot be opened.")
        if target_workspace.archived_at is not None and request.method not in {"GET", "HEAD", "OPTIONS"}:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This workspace is archived and read-only.")
        return AuthContext(user=user, workspace_id=workspace_id, role="ADMIN")

    if workspace_id is None:
        if not memberships:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account does not have an active personal workspace. Contact DepGuard support.",
            )
        if len(memberships) > 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Select an active workspace before using workspace data.",
            )
        membership = memberships[0]
    else:
        membership = next((item for item in memberships if item.workspace_id == workspace_id), None)
        if membership is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to the selected workspace.",
            )

    selected_workspace = db.query(Workspace).filter(Workspace.id == membership.workspace_id).first()
    if selected_workspace is None or selected_workspace.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="This workspace is no longer available.")
    if selected_workspace.archived_at is not None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This workspace is archived and unavailable to members.")

    if role_for_clerk_user(user.clerk_user_id) == "ADMIN":
        target_workspace = db.query(Workspace).filter(Workspace.id == membership.workspace_id).first()
        if target_workspace is not None and target_workspace.owner_user_id not in {None, user.id} and target_workspace.admin_access_granted_at is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This personal workspace is private. Its owner must explicitly share access with the Admin.",
            )

    return AuthContext(
        user=user,
        workspace_id=membership.workspace_id,
        role=role_for_clerk_user(user.clerk_user_id),
    )


def require_admin(context: AuthContext = Depends(get_current_user)) -> AuthContext:
    if context.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Workspace Admin access is required.")
    return context


def can_access_project(project, context: AuthContext) -> bool:
    return project.workspace_id == context.workspace_id and (
        context.role == "ADMIN" or project.owner_user_id == context.user.id
    )


def can_access_scan(scan, context: AuthContext) -> bool:
    if scan.workspace_id != context.workspace_id:
        return False
    if context.role == "ADMIN" or scan.created_by_user_id == context.user.id:
        return True
    if scan.project_id is not None:
        from app.models.project import Project

        # A project's owner can access scans associated with that project even
        # when another workspace member initiated the scan.
        from sqlalchemy.orm import object_session
        db = object_session(scan)
        return bool(db and db.query(Project.id).filter(
            Project.id == scan.project_id,
            Project.workspace_id == context.workspace_id,
            Project.owner_user_id == context.user.id,
        ).first())
    return False


def get_accessible_project(db: Session, project_id: int, context: AuthContext):
    from app.models.project import Project

    project = db.query(Project).filter(Project.id == project_id).first()
    if project is None or not can_access_project(project, context):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return project


def get_accessible_scan(db: Session, scan_id: int, context: AuthContext, *, include_deleted: bool = False):
    from app.models.scan import Scan

    query = db.query(Scan).filter(Scan.id == scan_id)
    if not include_deleted:
        query = query.filter(Scan.deleted_at.is_(None))
    scan = query.first()
    if scan is None or not can_access_scan(scan, context):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found.")
    return scan
