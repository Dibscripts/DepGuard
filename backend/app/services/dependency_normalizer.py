
import re

from app.schemas.dependency import Dependency


def normalize_package_name(name: str, ecosystem: str) -> str:
    """
    Normalize package names according to their ecosystem.
    """

    if ecosystem.lower() == "pypi":
        return re.sub(r"[-_.]+", "-", name).lower()

    return name.lower()


def deduplicate_dependencies(
    dependencies: list[Dependency]
) -> list[Dependency]:
    """
    Remove exact duplicate dependency records while
    preserving different versions and dependency types.
    """

    unique_dependencies = []
    seen = set()

    for dependency in dependencies:

        normalized_name = normalize_package_name(
            dependency.name,
            dependency.ecosystem
        )

        key = (
            normalized_name,
            dependency.declared_version,
            dependency.ecosystem.lower(),
            dependency.dependency_type,
            dependency.source_file
        )

        if key in seen:
            continue

        seen.add(key)
        unique_dependencies.append(dependency)

    return unique_dependencies


def find_version_conflicts(
    dependencies: list[Dependency]
) -> dict:
    """
    Identify packages that have multiple declared versions
    within the same ecosystem.
    """

    package_versions = {}

    for dependency in dependencies:

        normalized_name = normalize_package_name(
            dependency.name,
            dependency.ecosystem
        )

        key = (
            normalized_name,
            dependency.ecosystem.lower()
        )

        package_versions.setdefault(key, set()).add(
            dependency.declared_version
        )

    conflicts = {}

    for (name, ecosystem), versions in package_versions.items():

        if len(versions) > 1:
            conflicts[name] = {
                "ecosystem": ecosystem,
                "versions": sorted(versions)
            }

    return conflicts
