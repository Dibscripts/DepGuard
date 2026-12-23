
import re
from urllib import response
from urllib import response
from urllib.parse import urlparse
import httpx
from app.parsers.npm_parser import parse_package_json
from app.parsers.python_parser import parse_requirements_txt
from app.parsers.npm_lock_parser import parse_package_lock
from app.parsers.poetry_lock_parser import parse_poetry_lock
from app.parsers.pipfile_lock_parser import parse_pipfile_lock
from app.parsers.uv_lock_parser import parse_uv_lock

def validate_github_repo_url(repo_url: str) -> dict:
    """
    Validate a public GitHub repository URL.

    Returns the repository owner, name and canonical URL.
    """

    if not repo_url or not repo_url.strip():
        raise ValueError("GitHub repository URL cannot be empty.")

    repo_url = repo_url.strip()

    try:
        parsed_url = urlparse(repo_url)
    except ValueError:
        raise ValueError("Invalid GitHub repository URL.")

    if parsed_url.scheme != "https":
        raise ValueError("Only HTTPS GitHub URLs are allowed.")

    if parsed_url.hostname != "github.com":
        raise ValueError("URL must belong to github.com.")

    if parsed_url.username or parsed_url.password or parsed_url.port:
        raise ValueError("Credentials and custom ports are not allowed.")

    if parsed_url.query or parsed_url.fragment:
        raise ValueError("Query parameters and fragments are not allowed.")

    if "%" in parsed_url.path:
        raise ValueError("Encoded URL paths are not allowed.")

    path_parts = parsed_url.path.strip("/").split("/")

    if len(path_parts) != 2:
        raise ValueError(
            "URL must contain a GitHub owner and repository name."
        )

    owner, repo = path_parts

    if not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?", owner):
        raise ValueError("Invalid GitHub repository owner.")

    if repo.endswith(".git"):
        repo = repo[:-4]

    if not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", repo):
        raise ValueError("Invalid GitHub repository name.")

    if repo in {".", ".."} or ".." in repo:
        raise ValueError("Invalid GitHub repository name.")

    return {
        "owner": owner,
        "repository": repo,
        "url": f"https://github.com/{owner}/{repo}"
    }



async def fetch_github_repository(owner: str, repository: str) -> dict:
    """
    Verify that a GitHub repository exists and is public.
    Retrieve its basic information.
    """

    api_url = (
        f"https://api.github.com/repos/{owner}/{repository}"
    )

    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                api_url,
                headers=headers,
                follow_redirects=True
)

            if response.url.host != "api.github.com":
                raise ValueError("Unexpected GitHub API redirect destination.")

        if response.status_code == 404:
            raise ValueError(
                "Repository not found or not publicly accessible."
            )

        if response.status_code == 403:
            raise ValueError(
                "GitHub API access is rate-limited or forbidden."
            )

        if response.status_code != 200:
            raise ValueError(
                f"GitHub API request failed: HTTP {response.status_code}"
            )

        data = response.json()

        if data.get("private") is True:
            raise ValueError(
                "Private repositories are not supported yet."
            )

        return {
            "owner": data["owner"]["login"],
            "repository": data["name"],
            "full_name": data["full_name"],
            "default_branch": data["default_branch"],
            "description": data.get("description"),
            "html_url": data["html_url"],
            "private": data["private"]
        }

    except httpx.TimeoutException:
        raise ValueError("GitHub API request timed out.")

    except httpx.RequestError:
        raise ValueError("Could not connect to GitHub API.")


async def discover_repository_manifests(
    owner: str,
    repository: str,
    default_branch: str
) -> list:
    """
    Discover supported dependency manifest files
    in the root directory of a GitHub repository.
    """

    api_url = (
        f"https://api.github.com/repos/"
        f"{owner}/{repository}/contents"
    )

    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    params = {
        "ref": default_branch
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:

            response = await client.get(
                api_url,
                headers=headers,
                params=params,
                follow_redirects=True
            )

            if response.url.host != "api.github.com":
                raise ValueError(
                    "Unexpected GitHub API redirect destination."
                )

        if response.status_code == 404:
            raise ValueError(
                "Repository contents or branch not found."
            )

        if response.status_code == 403:
            raise ValueError(
                "GitHub API access is rate-limited or forbidden."
            )

        if response.status_code != 200:
            raise ValueError(
                f"GitHub API request failed: HTTP {response.status_code}"
            )

        contents = response.json()

        if not isinstance(contents, list):
            raise ValueError(
                "Unexpected GitHub repository contents response."
            )

        supported_files = {
            "package.json",
            "package-lock.json",
            "requirements.txt",
            "poetry.lock",
            "Pipfile.lock",
            "uv.lock"
        }

        manifests = []

        for item in contents:

            if (
                item.get("type") == "file"
                and item.get("name") in supported_files
            ):
                manifests.append({
                    "filename": item["name"],
                    "download_url": item.get("download_url"),
                    "path": item.get("path")
                })

        return manifests

    except httpx.TimeoutException:
        raise ValueError("GitHub API request timed out.")

    except httpx.RequestError:
        raise ValueError("Could not connect to GitHub API.")


async def download_repository_manifest(download_url: str) -> str:
    """
    Download a dependency manifest securely from GitHub.
    Returns the file content as UTF-8 text.
    """

    from urllib.parse import urlparse

    parsed_url = urlparse(download_url)

    if (
        parsed_url.scheme != "https"
        or parsed_url.hostname != "raw.githubusercontent.com"
        or parsed_url.port is not None
        or parsed_url.username is not None
        or parsed_url.password is not None
        or parsed_url.query
        or parsed_url.fragment
    ):
        raise ValueError("Invalid GitHub manifest download URL.")

    max_file_size = 1024 * 1024  # 1 MB

    try:
        async with httpx.AsyncClient(
            timeout=15.0,
            follow_redirects=False
        ) as client:

            async with client.stream("GET", download_url) as response:

                if response.status_code != 200:
                    raise ValueError(
                        f"Manifest download failed: HTTP {response.status_code}"
                    )

                content_length = response.headers.get("content-length")

                if content_length:
                    try:
                        if int(content_length) > max_file_size:
                            raise ValueError(
                                "Manifest exceeds the 1 MB size limit."
                            )
                    except ValueError as error:
                        if str(error) == "Manifest exceeds the 1 MB size limit.":
                            raise
                        raise ValueError("Invalid manifest content length.")

                content = bytearray()

                async for chunk in response.aiter_bytes():
                    content.extend(chunk)

                    if len(content) > max_file_size:
                        raise ValueError(
                            "Manifest exceeds the 1 MB size limit."
                        )

        try:
            return content.decode("utf-8-sig")

        except UnicodeDecodeError:
            raise ValueError(
                "Manifest must contain valid UTF-8 text."
            )

    except httpx.TimeoutException:
        raise ValueError("Manifest download timed out.")

    except httpx.RequestError:
        raise ValueError("Could not connect to GitHub to download manifest.")


def parse_repository_manifest(filename: str, file_content: str) -> list:
    """
    Parse a downloaded GitHub dependency manifest
    using the existing DepGuard parsers.
    """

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

    raise ValueError(
        f"Unsupported dependency manifest: {filename}"
    )