import asyncio
import httpx

from app.core.severity import classify_severity


OSV_API_URL = "https://api.osv.dev/v1/query"

OSV_TIMEOUT = 15.0
MAX_RETRIES = 3
RETRY_DELAY = 1.0


async def query_osv(
    payload: dict,
    client: httpx.AsyncClient
):
    """
    Sends a request to OSV with automatic retry handling.
    """

    for attempt in range(1, MAX_RETRIES + 1):

        try:
            response = await client.post(
                OSV_API_URL,
                json=payload
            )

            response.raise_for_status()

            return response.json()

        except httpx.TimeoutException:

            if attempt == MAX_RETRIES:
                raise

        except httpx.RequestError:

            if attempt == MAX_RETRIES:
                raise

        except httpx.HTTPStatusError as error:

            status_code = error.response.status_code

            retryable = (
                status_code == 429
                or 500 <= status_code <= 599
            )

            if not retryable or attempt == MAX_RETRIES:
                raise

        await asyncio.sleep(RETRY_DELAY * attempt)


async def check_vulnerability(
    package_name: str,
    ecosystem: str,
    version: str,
    client: httpx.AsyncClient
):

    payload = {
        "package": {
            "name": package_name,
            "ecosystem": ecosystem
        },
        "version": version
    }

    data = await query_osv(
        payload=payload,
        client=client
    )

    vulnerabilities = []

    for vuln in data.get("vulns", []):

        affected_info = []

        for affected in vuln.get("affected", []):

            package_info = affected.get("package", {})

            if (
                package_info.get("name") != package_name
                or package_info.get("ecosystem") != ecosystem
            ):
                continue

            for version_range in affected.get("ranges", []):

                events = version_range.get("events", [])
                introduced = None

                for event in events:
                    if "introduced" in event:
                        if introduced is not None:
                            affected_info.append({
                                "introduced_version": introduced,
                                "fixed_version": None,
                            })
                        introduced = event["introduced"]
                    elif "fixed" in event:
                        affected_info.append({
                            "introduced_version": introduced,
                            "fixed_version": event["fixed"],
                        })
                        introduced = None
                    elif "last_affected" in event:
                        affected_info.append({
                            "introduced_version": introduced,
                            "fixed_version": None,
                            "last_affected_version": event["last_affected"],
                        })
                        introduced = None
                    elif "limit" in event:
                        affected_info.append({
                            "introduced_version": introduced,
                            "fixed_version": None,
                            "limit_version": event["limit"],
                        })
                        introduced = None

                if introduced is not None:
                    affected_info.append({
                        "introduced_version": introduced,
                        "fixed_version": None,
                    })

        vulnerabilities.append({
            "id": vuln.get("id"),
            "summary": vuln.get("summary"),
            "details": vuln.get("details"),
            "aliases": vuln.get("aliases", []),

            "severity": classify_severity(
                vuln.get("database_specific", {}).get("severity")
            ),

            "cvss": vuln.get("severity", []),
            "published": vuln.get("published"),
            "modified": vuln.get("modified"),
            "affected_versions": affected_info,
            "references": vuln.get("references", [])
        })

    return {
        "package_name": package_name,
        "ecosystem": ecosystem,
        "version": version,
        "vulnerable": len(vulnerabilities) > 0,
        "total_vulnerabilities": len(vulnerabilities),
        "vulnerabilities": vulnerabilities
    }
