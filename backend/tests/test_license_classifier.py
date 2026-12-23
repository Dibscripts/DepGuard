
import pytest

from app.core.license_classifier import classify_license


@pytest.mark.parametrize(
    "license_name, expected_category",
    [
        ("MIT", "PERMISSIVE"),
        ("Apache-2.0", "PERMISSIVE"),
        ("GPL-3.0", "COPYLEFT"),
        ("LGPL-3.0", "WEAK_COPYLEFT"),
        ("MPL-2.0", "WEAK_COPYLEFT"),
        ("Proprietary", "PROPRIETARY"),
        ("UNKNOWN", "UNKNOWN"),
        ("SomeUnknownLicense", "UNKNOWN"),
    ]
)
def test_classify_license(license_name, expected_category):
    assert classify_license(license_name) == expected_category
