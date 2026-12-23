
import pytest

from app.core.severity import classify_severity


@pytest.mark.parametrize(
    "input_value, expected",
    [
        ("CRITICAL", "CRITICAL"),
        ("HIGH", "HIGH"),
        ("MODERATE", "MEDIUM"),
        ("MEDIUM", "MEDIUM"),
        ("LOW", "LOW"),
        (None, "UNKNOWN"),
        ("UNKNOWN_VALUE", "UNKNOWN"),
    ]
)
def test_classify_severity(input_value, expected):
    assert classify_severity(input_value) == expected
