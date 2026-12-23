import httpx
from packaging.version import Version, InvalidVersion

async def fetch_npm_latest_version(
    package_name: str,
    client: httpx.AsyncClient
):
    url = f"https://registry.npmjs.org/{package_name}/latest"

    response = await client.get(url)
    response.raise_for_status()

    package_data = response.json()

    return package_data.get("version")

async def fetch_pypi_latest_version(
    package_name: str,
    client: httpx.AsyncClient
):
    url = f"https://pypi.org/pypi/{package_name}/json"

    response = await client.get(url)
    response.raise_for_status()

    package_data = response.json()

    return package_data["info"].get("version")

def compare_versions(
    current_version: str,
    latest_version: str
):
    try:
        current = Version(current_version)
        latest = Version(latest_version)

        if current < latest:
            return "OUTDATED"

        elif current == latest:
            return "UP_TO_DATE"

        else:
            return "AHEAD"

    except InvalidVersion:
        return "UNKNOWN"


async def check_outdated_dependency(
    package_name: str,
    current_version: str,
    ecosystem: str,
    client: httpx.AsyncClient
):
    try:
        if ecosystem.lower() == "npm":
            latest_version = await fetch_npm_latest_version(
                package_name,
                client
            )

        elif ecosystem.lower() == "pypi":
            latest_version = await fetch_pypi_latest_version(
                package_name,
                client
            )

        else:
            return {
                "status": "UNKNOWN",
                "reason": "Unsupported ecosystem."
            }

        if not latest_version:
            return {
                "status": "UNKNOWN",
                "reason": "Latest version could not be retrieved."
            }

        status = compare_versions(
            current_version,
            latest_version
        )

        return {
            "package_name": package_name,
            "ecosystem": ecosystem,
            "current_version": current_version,
            "latest_version": latest_version,
            "status": status
        }

    except httpx.TimeoutException:
        return {
            "status": "FAILED",
            "reason": "Package registry request timed out."
        }

    except httpx.HTTPStatusError as error:
        return {
            "status": "FAILED",
            "reason": f"Registry returned HTTP {error.response.status_code}."
        }

    except httpx.RequestError:
        return {
            "status": "FAILED",
            "reason": "Unable to connect to package registry."
        }