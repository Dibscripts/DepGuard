
from app.schemas.dependency import Dependency
from app.services.dependency_normalizer import (
    deduplicate_dependencies,
    find_version_conflicts
)


def test_removes_exact_duplicates():
    dependencies = [
        Dependency(
            name="Django",
            declared_version="5.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        ),
        Dependency(
            name="django",
            declared_version="5.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        )
    ]

    result = deduplicate_dependencies(dependencies)

    assert len(result) == 1


def test_preserves_different_versions():
    dependencies = [
        Dependency(
            name="Django",
            declared_version="5.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        ),
        Dependency(
            name="Django",
            declared_version="4.2",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        )
    ]

    result = deduplicate_dependencies(dependencies)

    assert len(result) == 2


def test_preserves_dependency_types():
    dependencies = [
        Dependency(
            name="pytest",
            declared_version="8.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="Pipfile.lock"
        ),
        Dependency(
            name="pytest",
            declared_version="8.0",
            ecosystem="PyPI",
            dependency_type="devDependencies",
            source_file="Pipfile.lock"
        )
    ]

    result = deduplicate_dependencies(dependencies)

    assert len(result) == 2


def test_detects_version_conflicts():
    dependencies = [
        Dependency(
            name="Django",
            declared_version="5.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        ),
        Dependency(
            name="django",
            declared_version="4.2",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="poetry.lock"
        )
    ]

    conflicts = find_version_conflicts(dependencies)

    assert "django" in conflicts
    assert conflicts["django"]["versions"] == ["4.2", "5.0"]


def test_no_conflict_for_same_version():
    dependencies = [
        Dependency(
            name="requests",
            declared_version="2.32.3",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="requirements.txt"
        ),
        Dependency(
            name="Requests",
            declared_version="2.32.3",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="requirements.txt"
        )
    ]

    conflicts = find_version_conflicts(dependencies)

    assert conflicts == {}


def test_pypi_package_name_normalization():
    from app.services.dependency_normalizer import normalize_package_name

    assert normalize_package_name("my_package", "PyPI") == "my-package"
    assert normalize_package_name("my.package", "PyPI") == "my-package"
    assert normalize_package_name("MY-PACKAGE", "PyPI") == "my-package"


def test_deduplication_with_different_pypi_name_formats():
    dependencies = [
        Dependency(
            name="my_package",
            declared_version="1.0.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="requirements.txt"
        ),
        Dependency(
            name="my.package",
            declared_version="1.0.0",
            ecosystem="PyPI",
            dependency_type="dependencies",
            source_file="requirements.txt"
        )
    ]

    result = deduplicate_dependencies(dependencies)

    assert len(result) == 1
