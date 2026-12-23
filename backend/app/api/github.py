

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.github import GitHubScanRequest
from app.services.github_scan_service import scan_github_repository


router = APIRouter(
    prefix="/github",
    tags=["GitHub Repository Scanning"]
)


@router.post("/scan")
async def scan_repository(
    request: GitHubScanRequest,
    db: Session = Depends(get_db)
):
    try:
        return await scan_github_repository(
            repo_url=request.repo_url,
            db=db
        )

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
