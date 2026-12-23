
from fastapi import dependencies
from sqlalchemy.orm import Session

from app.models.settings import Settings

from app.services.github_service import (
    validate_github_repo_url,
    fetch_github_repository,
    discover_repository_manifests,
    download_repository_manifest,
    parse_repository_manifest
)

from app.services.dependency_scanner import scan_dependencies
from app.services.scan_storage import save_scan_result
from app.services.dependency_normalizer import (
    deduplicate_dependencies,
    find_version_conflicts
)


NPM_FILES = {
    "package.json",
    "package-lock.json"
}

PYTHON_FILES = {
    "requirements.txt",
    "poetry.lock",
    "Pipfile.lock",
    "uv.lock"
}



def select_manifests(manifests: list) -> list:
    """
    Prefer lockfiles over ordinary manifests.

    Reject repositories containing multiple Python lockfiles
    because they may represent different environments.
    """

    filenames = {
        manifest["filename"]
        for manifest in manifests
    }

    selected = []

    # npm: Prefer package-lock.json.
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

    # Python: Identify available lockfiles.
    python_lockfiles = {
        "poetry.lock",
        "Pipfile.lock",
        "uv.lock"
    }

    available_python_lockfiles = (
        filenames & python_lockfiles
    )

    # Multiple Python lockfiles are ambiguous.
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



async def scan_github_repository(repo_url: str, db: Session) -> dict:
    """
    Scan a public GitHub repository using DepGuard's
    existing vulnerability, license and outdated analysis.
    """

    # 1. Validate repository URL.
    repo = validate_github_repo_url(repo_url)

    # 2. Retrieve repository information.
    repo_info = await fetch_github_repository(
        repo["owner"],
        repo["repository"]
    )

    # 3. Discover supported manifests.
    manifests = await discover_repository_manifests(
        repo_info["owner"],
        repo_info["repository"],
        repo_info["default_branch"]
    )

    if not manifests:
        raise ValueError(
            "No supported dependency manifests found in the repository root."
        )

    # 4. Select preferred manifests.
    manifests = select_manifests(manifests)

    if not manifests:
        raise ValueError(
            "No usable dependency manifests found."
        )

    # 5. Check enabled ecosystems.
    settings = db.query(Settings).filter(
        Settings.id == 1
    ).first()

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

    # 6. Download and parse manifests.
    dependencies = []
    discovered_files = []

    for manifest in manifests:
        content = await download_repository_manifest(
            manifest["download_url"]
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

    # Remove exact duplicate dependency records.
    dependencies = deduplicate_dependencies(dependencies)

    # Identify packages with conflicting versions.
    version_conflicts = find_version_conflicts(dependencies)

    # 7. Run existing dependency analysis.
    scan_result = await scan_dependencies(dependencies)

    # 8. Save scan results.
    saved_scan = save_scan_result(
        db=db,
        filename=repo_info["full_name"],
        scan_result=scan_result,
        dependencies=[
            dependency.model_dump()
            for dependency in dependencies
        ],
        source_type="GITHUB",
        repository_url=repo_info["html_url"],
        repository_branch=repo_info["default_branch"]
    )

    # 9. Return scan information.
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
        **scan_result
    }
