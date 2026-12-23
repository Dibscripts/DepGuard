
import tomllib

from app.schemas.dependency import Dependency


def parse_uv_lock(file_content: str):
    try:
        data = tomllib.loads(file_content)

    except tomllib.TOMLDecodeError:
        raise ValueError("Invalid uv.lock file")

    packages = data.get("package")

    if not isinstance(packages, list):
        raise ValueError("Invalid package section in uv.lock")

    package_map = {}

    root_package = None

    for package in packages:
        if not isinstance(package, dict):
            continue

        source = package.get("source", {})

        # Identify the root project.
        if isinstance(source, dict) and (
        source.get("virtual") == "."
        or source.get("editable") == "."
        ):
            root_package = package
            continue

        # Accept only registry packages.
        if not isinstance(source, dict):
            continue

        registry = source.get("registry", "")

        if "pypi.org" not in str(registry).lower():
            continue

        name = package.get("name")
        version = package.get("version")

        if not isinstance(name, str) or not name.strip():
            continue

        if not isinstance(version, str) or not version.strip():
            continue

        package_map.setdefault(name.lower(), []).append(package)

    if root_package is None:
        raise ValueError("Root project not found in uv.lock")

    def collect_dependencies(entries):
        collected = set()
        pending = []

        for entry in entries:
            if isinstance(entry, dict):
                name = entry.get("name")

                if isinstance(name, str):
                    pending.append(name.lower())

        while pending:
            name = pending.pop()

            if name in collected:
                continue

            collected.add(name)

            packages = package_map.get(name, [])

            for package in packages:
                for dependency in package.get("dependencies", []):
                    if isinstance(dependency, dict):
                        dependency_name = dependency.get("name")

                    if isinstance(dependency_name, str):
                        pending.append(dependency_name.lower())

        return collected

    runtime_names = collect_dependencies(
        root_package.get("dependencies", [])
    )

    dev_groups = root_package.get("dev-dependencies", {})

    dev_entries = []

    if isinstance(dev_groups, dict):
        for group in dev_groups.values():
            if isinstance(group, list):
                dev_entries.extend(group)

    dev_names = collect_dependencies(dev_entries)

    dependencies = []

    for name, packages in package_map.items():

        dependency_type = (
                "dependencies"
                if name in runtime_names
                else "devDependencies"
                if name in dev_names
                else "dependencies"
        )

        for package in packages:
            dependencies.append(
                Dependency(
                    name=package["name"],
                    declared_version=package["version"],
                    ecosystem="PyPI",
                    dependency_type=dependency_type,
                    source_file="uv.lock"
                )
            )

    return dependencies
