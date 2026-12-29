from sqlalchemy.orm import Session

from app.models.settings import Settings

from app.services.github_service import (
    validate_github_repo_url,
    fetch_github_repository,
    discover_repository_manifests,
    download_repository_manifest,
    parse_repository_manifest,
)

from app.services.dependency_scanner import scan_dependencies
from app.services.scan_storage import save_scan_result
from app.services.dependency_normalizer import (
    deduplicate_dependencies,
    find_version_conflicts,
)

NPM_FILES = {"package.json", "package-lock.json"}
PYTHON_FILES = {"requirements.txt", "poetry.lock", "Pipfile.lock", "uv.lock"}


def select_manifests(manifests: list) -> list:
    """Prefer lockfiles and reject ambiguous Python lockfile combinations."""

    filenames = {manifest["filename"] for manifest in manifests}
    selected = []

    if "package-lock.json" in filenames:
        selected.extend(
            manifest
            for manifest in manifests
            if manifest["filename"] == "package-lock.json"
        )
    elif "package.json" in filenames:
        selected.extend(
            manifest
            for manifest in manifests
            if manifest["filename"] == "package.json"
        )

    python_lockfiles = {"poetry.lock", "Pipfile.lock", "uv.lock"}
    available_python_lockfiles = filenames & python_lockfiles

    if len(available_python_lockfiles) > 1:
        raise ValueError(
            "Multiple Python lockfiles found. "
            "Please keep only the lockfile for the "
            "environment you want DepGuard to scan."
        )

    if len(available_python_lockfiles) == 1:
        selected.extend(
            manifest
            for manifest in manifests
            if manifest["filename"] in available_python_lockfiles
        )
    elif "requirements.txt" in filenames:
        selected.extend(
            manifest
            for manifest in manifests
            if manifest["filename"] == "requirements.txt"
        )

    return selected


async def scan_github_repository(
    repo_url: str,
    db: Session,
    workspace_id: int,
    created_by_user_id: int,
    project_id: int | None = None,
) -> dict:
    """Scan a public GitHub repository using DepGuard's existing analysis."""

    repo = validate_github_repo_url(repo_url)
    repo_info = await fetch_github_repository(
        repo["owner"],
        repo["repository"]
    )

    manifests = await discover_repository_manifests(
        repo_info["owner"],
        repo_info["repository"],
        repo_info["default_branch"]
    )

    if not manifests:
        raise ValueError(
            "No supported dependency manifests found in the repository root."
        )

    manifests = select_manifests(manifests)
    if not manifests:
        raise ValueError("No usable dependency manifests found.")

    settings = db.query(Settings).filter(Settings.workspace_id == workspace_id).first()

    if settings is not None:
        max_file_size_mb = settings.max_file_size_mb or 1
    else:
        max_file_size_mb = 1

    # Fail safely if a stored setting is invalid or was modified outside the API.
    if max_file_size_mb not in (1, 2, 5):
        max_file_size_mb = 1

    for manifest in manifests:
        filename = manifest["filename"]

        if filename in NPM_FILES:
            if settings is not None and not settings.enable_npm:
                raise PermissionError(
                    "npm scanning is disabled in DepGuard settings."
                )
        elif filename in PYTHON_FILES:
            if settings is not None and not settings.enable_pypi:
                raise PermissionError(
                    "PyPI scanning is disabled in DepGuard settings."
                )

    dependencies = []
    discovered_files = []

    for manifest in manifests:
        content = await download_repository_manifest(
            manifest["download_url"],
            max_file_size_mb=max_file_size_mb
        )
        parsed_dependencies = parse_repository_manifest(
            manifest["filename"],
            content
        )
        dependencies.extend(parsed_dependencies)
        discovered_files.append(manifest["filename"])

    if not dependencies:
        raise ValueError(
            "No dependencies found in the selected repository manifests."
        )

    dependencies = deduplicate_dependencies(dependencies)
    version_conflicts = find_version_conflicts(dependencies)
    scan_result = await scan_dependencies(dependencies)

    saved_scan = save_scan_result(
        db=db,
        filename=repo_info["full_name"],
        scan_result=scan_result,
        dependencies=[dependency.model_dump() for dependency in dependencies],
        source_type="GITHUB",
        repository_url=repo_info["html_url"],
        repository_branch=repo_info["default_branch"],
        project_id=project_id,
        workspace_id=workspace_id,
        created_by_user_id=created_by_user_id,
    )

    return {
        "status": "success",
        "message": "GitHub repository scan completed successfully.",
        "scan_id": saved_scan.id,
        "repository": repo_info["full_name"],
        "repository_url": repo_info["html_url"],
        "branch": repo_info["default_branch"],
        "manifest_files": discovered_files,
        "unique_dependencies": len(dependencies),
        "version_conflicts": version_conflicts,
        **scan_result,
    }
