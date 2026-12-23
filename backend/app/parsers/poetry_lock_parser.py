
import tomllib

from app.schemas.dependency import Dependency


def parse_poetry_lock(file_content: str):

    try:
        data = tomllib.loads(file_content)

    except tomllib.TOMLDecodeError:
        raise ValueError("Invalid poetry.lock file")

    packages = data.get("package")

    if not isinstance(packages, list):
        raise ValueError("Invalid package section in poetry.lock")

    dependencies = []

    for package in packages:

        if not isinstance(package, dict):
            continue

        package_name = package.get("name")
        version = package.get("version")

        if not isinstance(package_name, str) or not package_name.strip():
            continue

        if not isinstance(version, str) or not version.strip():
            continue

        groups = package.get("groups", [])

        if not isinstance(groups, list):
            groups = []

        category = package.get("category", "main")

        if package.get("optional", False):
            dependency_type = "optionalDependencies"

        elif "dev" in groups or category == "dev":
            dependency_type = "devDependencies"

        else:
            dependency_type = "dependencies"

        dependencies.append(
            Dependency(
                name=package_name,
                declared_version=version,
                ecosystem="PyPI",
                dependency_type=dependency_type,
                source_file="poetry.lock"
            )
        )

    return dependencies
