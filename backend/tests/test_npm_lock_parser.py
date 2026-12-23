
import pytest

from app.parsers.npm_lock_parser import parse_package_lock


def test_parse_package_lock_v3():
    content = """
    {
        "name": "test-project",
        "lockfileVersion": 3,
        "packages": {
            "": {
                "name": "test-project"
            },
            "node_modules/express": {
                "version": "4.18.2"
            },
            "node_modules/axios": {
                "version": "1.6.0"
            }
        }
    }
    """

    result = parse_package_lock(content)

    assert len(result) == 2
    assert result[0].name == "express"
    assert result[0].declared_version == "4.18.2"
    assert result[1].name == "axios"
    assert result[1].declared_version == "1.6.0"


def test_parse_package_lock_v2():
    content = """
    {
        "lockfileVersion": 2,
        "packages": {
            "": {},
            "node_modules/lodash": {
                "version": "4.17.21"
            }
        }
    }
    """

    result = parse_package_lock(content)

    assert len(result) == 1
    assert result[0].name == "lodash"
    assert result[0].declared_version == "4.17.21"


def test_nested_package_name():
    content = """
    {
        "lockfileVersion": 3,
        "packages": {
            "": {},
            "node_modules/@types/node": {
                "version": "22.9.1"
            }
        }
    }
    """

    result = parse_package_lock(content)

    assert len(result) == 1
    assert result[0].name == "@types/node"


def test_dependency_types():
    content = """
    {
        "lockfileVersion": 3,
        "packages": {
            "": {},
            "node_modules/express": {
                "version": "4.18.2"
            },
            "node_modules/jest": {
                "version": "29.0.0",
                "dev": true
            },
            "node_modules/fsevents": {
                "version": "2.3.3",
                "optional": true
            }
        }
    }
    """

    result = parse_package_lock(content)

    types = {
        dependency.name: dependency.dependency_type
        for dependency in result
    }

    assert types["express"] == "dependencies"
    assert types["jest"] == "devDependencies"
    assert types["fsevents"] == "optionalDependencies"


def test_invalid_json():
    with pytest.raises(ValueError, match="Invalid package-lock.json"):
        parse_package_lock("{invalid json}")


def test_unsupported_lockfile_version():
    content = """
    {
        "lockfileVersion": 1,
        "packages": {}
    }
    """

    with pytest.raises(ValueError, match="Only package-lock.json versions 2 and 3"):
        parse_package_lock(content)


def test_missing_packages_section():
    content = '{"lockfileVersion": 3}'

    with pytest.raises(ValueError, match="Invalid packages section"):
        parse_package_lock(content)


def test_empty_lockfile():
    content = """
    {
        "lockfileVersion": 3,
        "packages": {
            "": {}
        }
    }
    """

    result = parse_package_lock(content)

    assert result == []
