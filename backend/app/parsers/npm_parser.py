import json

from app.schemas.dependency import Dependency


def parse_package_json(file_content: str):

    try:
        data = json.loads(file_content)

    except json.JSONDecodeError:
        raise ValueError("Invalid package.json file")

    if not isinstance(data, dict):
        raise ValueError("package.json must contain a JSON object")

    dependencies = []

    dependency_groups = [
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies"
    ]

    for group in dependency_groups:

        packages = data.get(group, {})

        if not isinstance(packages, dict):
            raise ValueError(f"{group} must be a JSON object")

        for package_name, version in packages.items():

            if not isinstance(package_name, str) or not package_name.strip():
                raise ValueError("Package names must be non-empty strings")

            if not isinstance(version, str) or not version.strip():
                raise ValueError(
                    f"Invalid version declaration for package: {package_name}"
                )

            dependency = Dependency(
                name=package_name,
                declared_version=version,
                ecosystem="npm",
                dependency_type=group,
                source_file="package.json"
            )

            dependencies.append(dependency)

    return dependencies