
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.settings import Settings

from app.parsers.npm_parser import parse_package_json
from app.parsers.npm_lock_parser import parse_package_lock
from app.parsers.python_parser import parse_requirements_txt
from app.parsers.poetry_lock_parser import parse_poetry_lock
from app.parsers.pipfile_lock_parser import parse_pipfile_lock
from app.parsers.uv_lock_parser import parse_uv_lock

from app.services.dependency_scanner import scan_dependencies
from app.services.scan_storage import save_scan_result


router = APIRouter(
    prefix="/scans",
    tags=["Dependency Scanning"]
)

MAX_FILE_SIZE = 1024 * 1024  # 1 MB

SUPPORTED_FILES = [
    "package.json",
    "package-lock.json",
    "requirements.txt",
    "poetry.lock",
    "Pipfile.lock",
    "uv.lock"
]


def check_ecosystem_enabled(
    filename: str,
    db: Session
):
    """
    Check whether the uploaded file's ecosystem
    is enabled in application settings.
    """

    settings = db.query(Settings).filter(
        Settings.id == 1
    ).first()

    if settings is None:
        return

    if filename in ["package.json", "package-lock.json"]:
        if not settings.enable_npm:
            raise HTTPException(
                status_code=403,
                detail="npm scanning is disabled in DepGuard settings."
            )

    if filename in [
        "requirements.txt",
        "poetry.lock",
        "Pipfile.lock",
        "uv.lock"
    ]:
        if not settings.enable_pypi:
            raise HTTPException(
                status_code=403,
                detail="PyPI scanning is disabled in DepGuard settings."
            )


def parse_uploaded_content(
    filename: str,
    content: bytes
):
    """
    Decode and parse the uploaded dependency file.
    """

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    try:
        file_content = content.decode("utf-8-sig")

        if filename == "package.json":
            return parse_package_json(file_content)

        elif filename == "package-lock.json":
            return parse_package_lock(file_content)

        elif filename == "requirements.txt":
            return parse_requirements_txt(file_content)

        elif filename == "poetry.lock":
            return parse_poetry_lock(file_content)

        elif filename == "Pipfile.lock":
            return parse_pipfile_lock(file_content)

        elif filename == "uv.lock":
            return parse_uv_lock(file_content)

        raise HTTPException(
            status_code=415,
            detail="Unsupported dependency file."
        )

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="File must contain valid UTF-8 text."
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


async def read_dependency_file(file: UploadFile):
    """
    Validate file size and read uploaded content.
    """

    content = await file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds the 1 MB limit."
        )

    return content


def validate_filename(filename: str):
    """
    Accept only supported dependency filenames.
    """

    if filename not in SUPPORTED_FILES:
        raise HTTPException(
            status_code=415,
            detail=(
                "Only package.json, package-lock.json, "
                "requirements.txt, poetry.lock, "
                "Pipfile.lock and uv.lock are supported."
            )
        )


@router.post("/parse")
async def parse_dependency_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    filename = file.filename or ""

    try:
        validate_filename(filename)

        check_ecosystem_enabled(filename, db)

        content = await read_dependency_file(file)

        dependencies = parse_uploaded_content(
            filename,
            content
        )

        return {
            "status": "success",
            "filename": filename,
            "total_dependencies": len(dependencies),
            "dependencies": [
                dependency.model_dump()
                for dependency in dependencies
            ]
        }

    finally:
        await file.close()


@router.post("/analyze")
async def analyze_dependency_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    filename = file.filename or ""

    try:
        validate_filename(filename)

        check_ecosystem_enabled(filename, db)

        content = await read_dependency_file(file)

        dependencies = parse_uploaded_content(
            filename,
            content
        )

        scan_result = await scan_dependencies(dependencies)

        saved_scan = save_scan_result(
            db=db,
            filename=filename,
            scan_result=scan_result,
            dependencies=[
                dependency.model_dump()
                for dependency in dependencies
            ]
        )

        return {
            "status": "success",
            "message": "Scan completed and saved successfully.",
            "scan_id": saved_scan.id,
            "filename": filename,
            **scan_result
        }

    finally:
        await file.close()
