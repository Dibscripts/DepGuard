
import pytest

from app.parsers.pipfile_lock_parser import parse_pipfile_lock


def test_parse_pipfile_lock():
    content = """
    {
        "default": {
            "requests": {
                "version": "==2.32.3"
            },
            "flask": {
                "version": "==3.0.3"
            }
        },
        "develop": {
            "pytest": {
                "version": "==8.3.2"
            }
        }
    }
    """

    result = parse_pipfile_lock(content)

    assert len(result) == 3
    assert result[0].name == "requests"
    assert result[0].declared_version == "2.32.3"
    assert result[1].name == "flask"
    assert result[2].name == "pytest"


def test_dependency_types():
    content = """
    {
        "default": {
            "requests": {"version": "==2.32.3"}
        },
        "develop": {
            "pytest": {"version": "==8.3.2"}
        }
    }
    """

    result = parse_pipfile_lock(content)

    types = {
        dependency.name: dependency.dependency_type
        for dependency in result
    }

    assert types["requests"] == "dependencies"
    assert types["pytest"] == "devDependencies"


def test_exact_version_extraction():
    content = """
    {
        "default": {
            "django": {"version": "==5.0.0"}
        }
    }
    """

    result = parse_pipfile_lock(content)

    assert result[0].declared_version == "5.0.0"


def test_non_exact_versions_are_skipped():
    content = """
    {
        "default": {
            "requests": {"version": ">=2.0.0"},
            "flask": {"version": "~=3.0.0"}
        }
    }
    """

    result = parse_pipfile_lock(content)

    assert result == []


def test_invalid_json():
    with pytest.raises(ValueError, match="Invalid Pipfile.lock"):
        parse_pipfile_lock("{invalid json}")


def test_non_object_json():
    with pytest.raises(ValueError, match="JSON object"):
        parse_pipfile_lock("[]")


def test_invalid_dependency_section():
    content = '{"default": ["requests"]}'

    with pytest.raises(ValueError, match="default section"):
        parse_pipfile_lock(content)


def test_empty_lockfile():
    result = parse_pipfile_lock("{}")

    assert result == []
