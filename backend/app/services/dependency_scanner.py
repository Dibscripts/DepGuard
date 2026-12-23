
import asyncio
import httpx

from app.services.osv_service import check_vulnerability
from app.services.version_service import is_exact_version
from app.services.vulnerability_summary import (
    generate_vulnerability_summary
)
from app.services.license_service import (
    fetch_npm_license,
    fetch_pypi_license
)
from app.services.outdated_service import (
    check_outdated_dependency
)
from app.schemas.dependency import Dependency


MAX_CONCURRENT_SCANS = 5


async def scan_dependencies(dependencies: list[Dependency]):

    async with httpx.AsyncClient(timeout=15.0) as client:

        semaphore = asyncio.Semaphore(MAX_CONCURRENT_SCANS)

        async def scan_single_dependency(dependency):

            name = dependency.name
            version = dependency.declared_version
            ecosystem = dependency.ecosystem

            result = {
                "package_name": name,
                "ecosystem": ecosystem,
                "declared_version": version,

                # Vulnerability information
                "scan_status": "SKIPPED",
                "vulnerable": False,
                "total_vulnerabilities": 0,
                "vulnerabilities": [],

                # License information
                "license_status": "SKIPPED",
                "license": "UNKNOWN",
                "license_category": "UNKNOWN",

                # Outdated dependency information
                "outdated_status": "SKIPPED",
                "latest_version": None
            }

            if not is_exact_version(version, ecosystem):
                result["reason"] = (
                    "Version is not exact. Vulnerability, license "
                    "and outdated checks were skipped."
                )
                return result

            async with semaphore:

                # Vulnerability analysis
                try:
                    vulnerability_result = await check_vulnerability(
                        package_name=name,
                        ecosystem=ecosystem,
                        version=version,
                        client=client
                    )

                    result.update({
                        "scan_status": "COMPLETED",
                        "vulnerable": vulnerability_result["vulnerable"],
                        "total_vulnerabilities": (
                            vulnerability_result["total_vulnerabilities"]
                        ),
                        "vulnerabilities": (
                            vulnerability_result["vulnerabilities"]
                        )
                    })

                except httpx.TimeoutException:
                    result["scan_status"] = "FAILED"
                    result["vulnerability_error"] = (
                        "OSV API request timed out."
                    )

                except httpx.HTTPStatusError as error:
                    result["scan_status"] = "FAILED"
                    result["vulnerability_error"] = (
                        f"OSV API returned HTTP "
                        f"{error.response.status_code}."
                    )

                except httpx.RequestError:
                    result["scan_status"] = "FAILED"
                    result["vulnerability_error"] = (
                        "Unable to connect to the OSV API."
                    )

                # License analysis
                try:
                    if ecosystem.lower() == "npm":
                        license_result = await fetch_npm_license(
                            package_name=name,
                            version=version,
                            client=client
                        )

                    elif ecosystem.lower() == "pypi":
                        license_result = await fetch_pypi_license(
                            package_name=name,
                            version=version,
                            client=client
                        )

                    else:
                        raise ValueError(
                            f"Unsupported ecosystem: {ecosystem}"
                        )

                    result.update({
                        "license_status": "COMPLETED",
                        "license": license_result["license"],
                        "license_category": (
                            license_result["license_category"]
                        )
                    })

                except httpx.TimeoutException:
                    result["license_status"] = "FAILED"
                    result["license_error"] = (
                        "Package registry request timed out."
                    )

                except httpx.HTTPStatusError as error:
                    result["license_status"] = "FAILED"
                    result["license_error"] = (
                        f"Package registry returned HTTP "
                        f"{error.response.status_code}."
                    )

                except httpx.RequestError:
                    result["license_status"] = "FAILED"
                    result["license_error"] = (
                        "Unable to connect to the package registry."
                    )

                except ValueError as error:
                    result["license_status"] = "FAILED"
                    result["license_error"] = str(error)

                # Outdated dependency analysis
                outdated_result = await check_outdated_dependency(
                    package_name=name,
                    current_version=version,
                    ecosystem=ecosystem,
                    client=client
                )

                result.update({
                    "outdated_status": outdated_result["status"],
                    "latest_version": outdated_result.get(
                        "latest_version"
                    )
                })

                if outdated_result.get("reason"):
                    result["outdated_error"] = (
                        outdated_result["reason"]
                    )

            return result

        scan_results = await asyncio.gather(
            *[
                scan_single_dependency(dependency)
                for dependency in dependencies
            ]
        )

        # Vulnerability summary
        all_vulnerabilities = []

        for result in scan_results:
            all_vulnerabilities.extend(
                result["vulnerabilities"]
            )

        summary = generate_vulnerability_summary(
            all_vulnerabilities
        )

        # Vulnerability scan counts
        scanned_count = sum(
            item["scan_status"] == "COMPLETED"
            for item in scan_results
        )

        skipped_count = sum(
            item["scan_status"] == "SKIPPED"
            for item in scan_results
        )

        failed_count = sum(
            item["scan_status"] == "FAILED"
            for item in scan_results
        )

        # License scan counts
        license_scanned_count = sum(
            item["license_status"] == "COMPLETED"
            for item in scan_results
        )

        license_skipped_count = sum(
            item["license_status"] == "SKIPPED"
            for item in scan_results
        )

        license_failed_count = sum(
            item["license_status"] == "FAILED"
            for item in scan_results
        )

        # Outdated dependency counts
        outdated_count = sum(
            item["outdated_status"] == "OUTDATED"
            for item in scan_results
        )

        up_to_date_count = sum(
            item["outdated_status"] == "UP_TO_DATE"
            for item in scan_results
        )

        outdated_skipped_count = sum(
            item["outdated_status"] == "SKIPPED"
            for item in scan_results
        )

        outdated_failed_count = sum(
            item["outdated_status"] == "FAILED"
            for item in scan_results
        )

        outdated_unknown_count = sum(
            item["outdated_status"] == "UNKNOWN"
            for item in scan_results
        )

        return {
            "total_dependencies": len(dependencies),

            "scanned_dependencies": scanned_count,
            "skipped_dependencies": skipped_count,
            "failed_dependencies": failed_count,

            "license_scanned_dependencies": license_scanned_count,
            "license_skipped_dependencies": license_skipped_count,
            "license_failed_dependencies": license_failed_count,

            "outdated_dependencies": outdated_count,
            "up_to_date_dependencies": up_to_date_count,
            "outdated_skipped_dependencies": outdated_skipped_count,
            "outdated_failed_dependencies": outdated_failed_count,
            "outdated_unknown_dependencies": outdated_unknown_count,

            "summary": summary,
            "results": scan_results
        }
