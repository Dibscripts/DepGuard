def classify_severity(severity: str | None) -> str:
    if not severity:
        return "UNKNOWN"

    severity = severity.upper()

    allowed_levels = {
        "CRITICAL",
        "HIGH",
        "MODERATE",
        "MEDIUM",
        "LOW"
    }

    if severity not in allowed_levels:
        return "UNKNOWN"

    if severity == "MODERATE":
        return "MEDIUM"

    return severity