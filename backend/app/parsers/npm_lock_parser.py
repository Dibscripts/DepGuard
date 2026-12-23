
import json

from app.schemas.dependency import Dependency


def parse_package_lock(file_content: str):

    try:
        data = json.loads(file_content)

    except json.JSONDecodeError:
        raise ValueError("Invalid package-lock.json file")

    if not isinstance(data, dict):
        raise ValueError("package-lock.json must contain a JSON object")

    lockfile_version = data.get("lockfileVersion")

    if lockfile_version not in (2, 3):
        raise ValueError(
            "Only package-lock.json versions 2 and 3 are currently supported"
        )

    packages = data.get("packages")

    if not isinstance(packages, dict):
        raise ValueError("Invalid packages section in package-lock.json")

    dependencies = []

    for package_path, package_info in packages.items():

        # Skip the root project entry
        if not package_path:
            continue

        if not isinstance(package_info, dict):
            continue

        # Extract package name from node_modules path
        if "node_modules/" not in package_path:
            continue

        package_name = package_path.rsplit("node_modules/", 1)[-1]

        version = package_info.get("version")

        if not isinstance(version, str) or not version.strip():
            continue

        dependency_type = "dependencies"

        if package_info.get("dev"):
            dependency_type = "devDependencies"

        elif package_info.get("optional"):
            dependency_type = "optionalDependencies"

        dependencies.append(
            Dependency(
                name=package_name,
                declared_version=version,
                ecosystem="npm",
                dependency_type=dependency_type,
                source_file="package-lock.json"
            )
        )

    return dependencies
