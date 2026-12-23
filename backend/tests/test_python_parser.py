
import pytest

from app.parsers.python_parser import parse_requirements_txt


def test_parse_requirements_txt():
    content = """
    fastapi==0.115.0
    uvicorn>=0.30.0
    sqlalchemy>=2.0.0
    """

    result = parse_requirements_txt(content)

    assert len(result) == 3

    assert result[0].name == "fastapi"
    assert result[0].declared_version == "==0.115.0"

    assert result[1].name == "uvicorn"
    assert result[1].declared_version == ">=0.30.0"

    assert result[2].name == "sqlalchemy"
    assert result[2].declared_version == ">=2.0.0"


def test_skip_comments_and_blank_lines():
    content = """
    # Web framework

    fastapi==0.115.0

    # Server
    uvicorn>=0.30.0
    """

    result = parse_requirements_txt(content)

    assert len(result) == 2


def test_empty_requirements_file():
    result = parse_requirements_txt("")

    assert result == []


def test_invalid_requirement():
    content = "invalid requirement !!!"

    with pytest.raises(ValueError, match="Invalid requirement"):
        parse_requirements_txt(content)


def test_nested_requirement_file():
    content = "-r requirements-dev.txt"

    with pytest.raises(ValueError, match="Nested requirement"):
        parse_requirements_txt(content)


def test_editable_requirement():
    content = "-e ."

    with pytest.raises(ValueError, match="Editable requirements"):
        parse_requirements_txt(content)


def test_dependency_metadata():
    result = parse_requirements_txt("requests==2.32.3")

    dependency = result[0]

    assert dependency.ecosystem == "PyPI"
    assert dependency.dependency_type == "requirements"
    assert dependency.source_file == "requirements.txt"
