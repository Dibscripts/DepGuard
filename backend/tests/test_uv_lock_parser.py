
import pytest

from app.parsers.uv_lock_parser import parse_uv_lock


def test_parse_uv_lock():
    content = """
    version = 1

    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    assert len(result) == 1
    assert result[0].name == "requests"
    assert result[0].declared_version == "2.32.3"


def test_runtime_and_dev_dependencies():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests" }
    ]

    [package.dev-dependencies]
    test = [
        { name = "pytest" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }

    [[package]]
    name = "pytest"
    version = "8.3.2"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    types = {
        dependency.name: dependency.dependency_type
        for dependency in result
    }

    assert types["requests"] == "dependencies"
    assert types["pytest"] == "devDependencies"


def test_transitive_dependency_extraction():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    dependencies = [
        { name = "urllib3" }
    ]

    [[package]]
    name = "urllib3"
    version = "2.2.2"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    names = {dependency.name for dependency in result}

    assert "requests" in names
    assert "urllib3" in names
    assert len(result) == 2


def test_non_pypi_packages_are_filtered():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }

    [[package]]
    name = "custom-package"
    version = "1.0.0"
    source = { registry = "https://example.com/simple" }
    """

    result = parse_uv_lock(content)

    names = {dependency.name for dependency in result}

    assert "requests" in names
    assert "custom-package" not in names


def test_editable_root_project():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { editable = "." }
    dependencies = [
        { name = "requests" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    assert len(result) == 1
    assert result[0].name == "requests"


def test_invalid_toml():
    with pytest.raises(ValueError, match="Invalid uv.lock"):
        parse_uv_lock("[[package]")


def test_missing_package_section():
    with pytest.raises(ValueError, match="Invalid package section"):
        parse_uv_lock('name = "my-project"')


def test_root_project_not_found():
    content = """
    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    """

    with pytest.raises(ValueError, match="Root project not found"):
        parse_uv_lock(content)


def test_dependency_metadata():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests" }
    ]

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    assert result[0].ecosystem == "PyPI"
    assert result[0].source_file == "uv.lock"


def test_preserves_multiple_versions_of_same_package():
    content = """
    [[package]]
    name = "my-project"
    version = "1.0.0"
    source = { virtual = "." }
    dependencies = [
        { name = "requests", version = "==2.31.0" }
    ]

    [[package]]
    name = "requests"
    version = "2.31.0"
    source = { registry = "https://pypi.org/simple" }

    [[package]]
    name = "requests"
    version = "2.32.3"
    source = { registry = "https://pypi.org/simple" }
    """

    result = parse_uv_lock(content)

    requests_versions = [
        dependency.declared_version
        for dependency in result
        if dependency.name == "requests"
    ]

    assert len(requests_versions) == 2
    assert "2.31.0" in requests_versions
    assert "2.32.3" in requests_versions
