
import pytest

from app.parsers.poetry_lock_parser import parse_poetry_lock


def test_parse_poetry_lock():
    content = """
    [[package]]
    name = "requests"
    version = "2.32.3"
    groups = ["main"]

    [[package]]
    name = "pytest"
    version = "8.3.2"
    groups = ["dev"]

    [[package]]
    name = "colorama"
    version = "0.4.6"
    groups = ["main"]
    optional = true
    """

    result = parse_poetry_lock(content)

    assert len(result) == 3

    assert result[0].name == "requests"
    assert result[0].declared_version == "2.32.3"

    assert result[1].name == "pytest"
    assert result[1].declared_version == "8.3.2"

    assert result[2].name == "colorama"


def test_dependency_types():
    content = """
    [[package]]
    name = "requests"
    version = "2.32.3"
    groups = ["main"]

    [[package]]
    name = "pytest"
    version = "8.3.2"
    groups = ["dev"]

    [[package]]
    name = "colorama"
    version = "0.4.6"
    optional = true
    """

    result = parse_poetry_lock(content)

    types = {
        dependency.name: dependency.dependency_type
        for dependency in result
    }

    assert types["requests"] == "dependencies"
    assert types["pytest"] == "devDependencies"
    assert types["colorama"] == "optionalDependencies"


def test_dev_category():
    content = """
    [[package]]
    name = "pytest"
    version = "8.3.2"
    category = "dev"
    """

    result = parse_poetry_lock(content)

    assert result[0].dependency_type == "devDependencies"


def test_invalid_toml():
    with pytest.raises(ValueError, match="Invalid poetry.lock"):
        parse_poetry_lock("[[package]")


def test_missing_package_section():
    with pytest.raises(ValueError, match="Invalid package section"):
        parse_poetry_lock('name = "test-project"')


def test_empty_package_list():
    content = """
    [[package]]
    name = "requests"
    version = "2.32.3"
    """

    result = parse_poetry_lock(content)

    assert len(result) == 1


def test_invalid_package_records_are_skipped():
    content = """
    [[package]]
    name = ""
    version = "1.0.0"

    [[package]]
    name = "requests"
    version = ""
    """

    result = parse_poetry_lock(content)

    assert result == []


def test_dependency_metadata():
    content = """
    [[package]]
    name = "requests"
    version = "2.32.3"
    """

    result = parse_poetry_lock(content)

    assert result[0].ecosystem == "PyPI"
    assert result[0].source_file == "poetry.lock"
