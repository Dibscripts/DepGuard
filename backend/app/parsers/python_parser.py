from packaging.requirements import Requirement, InvalidRequirement

from app.schemas.dependency import Dependency


def parse_requirements_txt(file_content: str):

    dependencies = []

    for line_number, line in enumerate(file_content.splitlines(), start=1):

        line = line.strip()

        if not line or line.startswith("#"):
            continue

        if line.startswith(("-r ", "--requirement ")):
            raise ValueError(
                f"Nested requirement files are not supported at line {line_number}"
            )

        if line.startswith(("-e ", "--editable ")):
            raise ValueError(
                f"Editable requirements are not supported at line {line_number}"
            )

        try:
            requirement = Requirement(line)

            dependency = Dependency(
                name=requirement.name,
                declared_version=str(requirement.specifier) or "Not specified",
                ecosystem="PyPI",
                dependency_type="requirements",
                source_file="requirements.txt"
            )

            dependencies.append(dependency)

        except InvalidRequirement:
            raise ValueError(
                f"Invalid requirement at line {line_number}: {line}"
            )

    return dependencies