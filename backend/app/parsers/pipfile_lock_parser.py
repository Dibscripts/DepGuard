
import json

from app.schemas.dependency import Dependency


def parse_pipfile_lock(file_content: str):

    try:
        data = json.loads(file_content)

    except json.JSONDecodeError:
        raise ValueError("Invalid Pipfile.lock file")

    if not isinstance(data, dict):
        raise ValueError("Pipfile.lock must contain a JSON object")

    dependencies = []

    dependency_groups = [
        ("default", "dependencies"),
        ("develop", "devDependencies")
    ]

    for section, dependency_type in dependency_groups:

        packages = data.get(section, {})

        if not isinstance(packages, dict):
            raise ValueError(
                f"{section} section must be a JSON object"
            )

        for package_name, package_info in packages.items():

            if not isinstance(package_name, str) or not package_name.strip():
                continue

            if not isinstance(package_info, dict):
                continue

            version = package_info.get("version")

            if not isinstance(version, str) or not version.startswith("=="):
                continue

            resolved_version = version[2:]

            if not resolved_version.strip():
                continue

            dependencies.append(
                Dependency(
                    name=package_name,
                    declared_version=resolved_version,
                    ecosystem="PyPI",
                    dependency_type=dependency_type,
                    source_file="Pipfile.lock"
                )
            )

    return dependencies
