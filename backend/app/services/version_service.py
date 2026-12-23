import re
from packaging.version import Version, InvalidVersion


NPM_VERSION_PATTERN = re.compile(
    r"^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
    r"(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$"
)


def is_exact_version(version: str, ecosystem: str) -> bool:

    if not isinstance(version, str) or not version:
        return False

    version = version.strip()

    if ecosystem == "npm":
        return bool(NPM_VERSION_PATTERN.fullmatch(version))

    if ecosystem == "PyPI":
        try:
            Version(version)
            return True
        except InvalidVersion:
            return False

    return False