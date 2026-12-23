
import pytest

from app.parsers.npm_parser import parse_package_json


def test_parse_package_json():
    content = """
    {
        "dependencies": {
            "express": "^4.18.2",
            "axios": "^1.6.0"
        },
        "devDependencies": {
            "typescript": "^5.0.0"
        }
    }
    """

    result = parse_package_json(content)

    assert len(result) == 3
    assert result[0].name == "express"
    assert result[0].declared_version == "^4.18.2"
    assert result[0].dependency_type == "dependencies"
    assert result[1].name == "axios"
    assert result[2].name == "typescript"
    assert result[2].dependency_type == "devDependencies"


def test_parse_all_dependency_groups():
    content = """
    {
        "dependencies": {"express": "4.18.2"},
        "devDependencies": {"jest": "29.0.0"},
        "optionalDependencies": {"fsevents": "2.3.3"},
        "peerDependencies": {"react": "18.0.0"}
    }
    """

    result = parse_package_json(content)

    assert len(result) == 4
    assert {item.dependency_type for item in result} == {
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies"
    }


def test_invalid_json():
    with pytest.raises(ValueError, match="Invalid package.json"):
        parse_package_json("{invalid json}")


def test_non_object_json():
    with pytest.raises(ValueError, match="JSON object"):
        parse_package_json("[]")


def test_invalid_dependency_group():
    content = '{"dependencies": ["express"]}'

    with pytest.raises(ValueError, match="dependencies"):
        parse_package_json(content)


def test_empty_dependency_list():
    result = parse_package_json("{}")

    assert result == []
