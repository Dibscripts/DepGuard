
import pytest

from app.services.version_service import is_exact_version


@pytest.mark.parametrize(
    "version, ecosystem, expected",
    [
        ("4.17.19", "npm", True),
        ("^4.17.19", "npm", False),
        ("~4.17.19", "npm", False),
        (">=4.17.19", "npm", False),
        ("1.2.3", "npm", True),
        ("2.31.0", "PyPI", True),
        (">=2.31.0", "PyPI", False),
        ("~=2.31.0", "PyPI", False),
        ("invalid", "PyPI", False),
        ("1.2.3", "Unknown", False),
    ]
)
def test_is_exact_version(version, ecosystem, expected):
    assert is_exact_version(version, ecosystem) == expected


def test_empty_version():
    assert is_exact_version("", "npm") is False


def test_non_string_version():
    assert is_exact_version(None, "npm") is False


def test_version_with_whitespace():
    assert is_exact_version(" 4.17.19 ", "npm") is True
