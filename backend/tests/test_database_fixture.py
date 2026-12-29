
def test_isolated_database_connection(test_db):
    from sqlalchemy import text

    result = test_db.execute(text("SELECT 1")).scalar()

    assert result == 1


def test_project_table_exists(test_db):
    from sqlalchemy import inspect

    inspector = inspect(test_db.bind)

    assert inspector.has_table("projects")
    assert inspector.has_table("scans")
