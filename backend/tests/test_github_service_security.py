
import httpx
import pytest

from app.services.github_service import (
    fetch_github_repository,
    discover_repository_manifests,
)


class MockAsyncClient:
    """Mock HTTP client that returns an external redirect."""

    def __init__(self, timeout):
        self.follow_redirects = None
        self.requested_url = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_value, traceback):
        pass

    async def get(
        self,
        url,
        headers=None,
        params=None,
        follow_redirects=None
    ):
        self.follow_redirects = follow_redirects
        self.requested_url = url

        request = httpx.Request("GET", url)

        return httpx.Response(
            status_code=302,
            headers={
                "Location": "http://127.0.0.1:8000/internal"
            },
            request=request
        )


@pytest.mark.anyio
async def test_fetch_repository_rejects_redirect(monkeypatch):
    mock_client = MockAsyncClient

    monkeypatch.setattr(
        "app.services.github_service.httpx.AsyncClient",
        mock_client
    )

    with pytest.raises(ValueError, match="HTTP 302"):
        await fetch_github_repository("facebook", "react")


@pytest.mark.anyio
async def test_manifest_discovery_rejects_redirect(monkeypatch):
    mock_client = MockAsyncClient

    monkeypatch.setattr(
        "app.services.github_service.httpx.AsyncClient",
        mock_client
    )

    with pytest.raises(ValueError, match="HTTP 302"):
        await discover_repository_manifests(
            "facebook",
            "react",
            "main"
        )
