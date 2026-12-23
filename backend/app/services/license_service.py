import httpx
from app.core.license_classifier import classify_license


async def fetch_npm_license(package_name: str, version: str, client: httpx.AsyncClient):
    url = f"https://registry.npmjs.org/{package_name}/{version}"

    response = await client.get(url)
    response.raise_for_status()

    package_data = response.json()

    license_info = package_data.get("license")

    if isinstance(license_info, dict):
        license_info = license_info.get("type")

    if isinstance(license_info, str):
        license_info = license_info.strip()

    if not license_info:
        license_info = "UNKNOWN"

    return {
        "package_name": package_name,
        "version": version,
        "ecosystem": "npm",  # Use "PyPI" in the PyPI function
        "license": license_info,
        "license_category": classify_license(license_info),
    }


async def fetch_pypi_license(
    package_name: str, version: str, client: httpx.AsyncClient
):
    url = f"https://pypi.org/pypi/{package_name}/{version}/json"

    response = await client.get(url)
    response.raise_for_status()

    package_data = response.json()

    info = package_data.get("info", {})

    license_info = info.get("license")

    if isinstance(license_info, str):
        license_info = license_info.strip()

    if not license_info:
        license_info = "UNKNOWN"

    return {
        "package_name": package_name,
        "version": version,
        "ecosystem": "PyPI",  # Use "PyPI" in the PyPI function
        "license": license_info,
        "license_category": classify_license(license_info),
    }
