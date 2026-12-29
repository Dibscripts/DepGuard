import httpx
import pytest

from app.services.osv_service import query_osv
from app.services.outdated_service import check_outdated_dependency
from app.services.license_service import (
    fetch_npm_license,
    fetch_pypi_license
)


@pytest.mark.anyio
async def test_osv_retries_server_error():
    attempts = 0

    async def mock_handler(request):
        nonlocal attempts
        attempts += 1

        if attempts == 1:
            return httpx.Response(503, request=request)

        return httpx.Response(
            200,
            json={"vulns": []},
            request=request
        )

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(
        transport=transport
    ) as client:

        result = await query_osv(
            payload={"package": {"name": "lodash", "ecosystem": "npm"}},
            client=client
        )

    assert attempts == 2
    assert result == {"vulns": []}


@pytest.mark.anyio
async def test_osv_does_not_retry_404():
    attempts = 0

    async def mock_handler(request):
        nonlocal attempts
        attempts += 1

        return httpx.Response(
            404,
            request=request
        )

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(
        transport=transport
    ) as client:

        with pytest.raises(httpx.HTTPStatusError):
            await query_osv(
                payload={
                    "package": {
                        "name": "unknown-package",
                        "ecosystem": "npm"
                    }
                },
                client=client
            )

    assert attempts == 1

@pytest.mark.anyio
async def test_npm_registry_timeout():
    async def mock_handler(request):
        raise httpx.ReadTimeout("Request timed out")

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await check_outdated_dependency(
            "lodash", "4.17.19", "npm", client
        )

    assert result["status"] == "FAILED"
    assert "timed out" in result["reason"]


@pytest.mark.anyio
async def test_pypi_registry_server_error():
    async def mock_handler(request):
        return httpx.Response(503, request=request)

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await check_outdated_dependency(
            "requests", "2.31.0", "pypi", client
        )

    assert result["status"] == "FAILED"
    assert "503" in result["reason"]

@pytest.mark.anyio
async def test_npm_missing_license():
    async def mock_handler(request):
        return httpx.Response(
            200,
            json={"name": "test-package", "version": "1.0.0"},
            request=request
        )

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await fetch_npm_license(
            "test-package", "1.0.0", client
        )

    assert result["license"] == "UNKNOWN"
    assert result["license_category"] == "UNKNOWN"


@pytest.mark.anyio
async def test_pypi_valid_license():
    async def mock_handler(request):
        return httpx.Response(
            200,
            json={"info": {"license": "MIT"}},
            request=request
        )

    transport = httpx.MockTransport(mock_handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await fetch_pypi_license(
            "test-package", "1.0.0", client
        )

    assert result["license"] == "MIT"
    assert result["license_category"] == "PERMISSIVE"