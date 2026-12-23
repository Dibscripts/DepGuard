def classify_license(license_name: str) -> str:
    if not license_name or not license_name.strip():
        return "UNKNOWN"

    license_name = license_name.strip().upper()

    if license_name in ["UNKNOWN", "NONE", "N/A"]:
        return "UNKNOWN"

    # Permissive licenses
    permissive = [
        "MIT",
        "APACHE-2.0",
        "BSD-2-CLAUSE",
        "BSD-3-CLAUSE",
        "ISC",
        "ZLIB",
        "UNLICENSE"
    ]

    # Strong copyleft licenses
    copyleft = [
        "GPL-2.0",
        "GPL-3.0",
        "AGPL-3.0"
    ]

    # Weak copyleft licenses
    weak_copyleft = [
        "LGPL-2.1",
        "LGPL-3.0",
        "MPL-2.0",
        "EPL-2.0"
    ]

    if license_name in permissive:
        return "PERMISSIVE"

    if license_name in copyleft:
        return "COPYLEFT"

    if license_name in weak_copyleft:
        return "WEAK_COPYLEFT"

    if "PROPRIETARY" in license_name:
        return "PROPRIETARY"

    return "UNKNOWN"