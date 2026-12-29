
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.auth import AuthContext, get_accessible_project, get_current_user
from app.schemas.github import GitHubScanRequest
from app.services.github_scan_service import scan_github_repository

router = APIRouter(
    prefix="/github",
    tags=["GitHub Repository Scanning"]
)


@router.post("/scan")
async def scan_repository(
    request: GitHubScanRequest,
    db: Session = Depends(get_db),
    context: AuthContext = Depends(get_current_user),
):
    try:
        # Validate project if project_id is provided.
        project = None

        if request.project_id is not None:
            project = get_accessible_project(db, request.project_id, context)

            if project.is_archived:
                raise HTTPException(
                    status_code=400,
                    detail="Cannot scan an archived project."
                )

        # Start GitHub repository scan.
        return await scan_github_repository(
            repo_url=request.repo_url,
            db=db,
            project_id=project.id if project else None,
            workspace_id=context.workspace_id,
            created_by_user_id=context.user.id,
        )

    except HTTPException:
        raise

    except PermissionError as error:
        raise HTTPException(
            status_code=403,
            detail=str(error)
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
