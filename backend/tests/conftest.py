
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from sqlalchemy import event

from app.main import app
from app.db.database import Base, get_db
from app.core.auth import AuthContext, get_current_user
from app.models.identity import User, Workspace, WorkspaceMembership
from app.models.project import Project
from app.models.scan import Scan


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine
    )

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    workspace = Workspace(name="Test Workspace")
    user = User(clerk_user_id="user_test_admin")
    db.add_all([workspace, user])
    db.flush()
    db.add(WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role="ADMIN"))
    db.commit()

    @event.listens_for(db, "before_flush")
    def assign_test_ownership(session, flush_context, instances):
        for record in session.new:
            if isinstance(record, Project):
                record.workspace_id = record.workspace_id or workspace.id
                record.owner_user_id = record.owner_user_id or user.id
            elif isinstance(record, Scan):
                record.workspace_id = record.workspace_id or workspace.id
                record.created_by_user_id = record.created_by_user_id or user.id

    try:
        yield db
    finally:
        db.close()
        # SQLite cannot drop tables with cyclic foreign-key references while
        # foreign-key enforcement is enabled. Disable it for teardown, then
        # drop each table directly so SQLAlchemy does not try to sort the cycle.
        with engine.connect() as connection:
            connection.exec_driver_sql("PRAGMA foreign_keys=OFF")
            connection.commit()
            for table in reversed(list(Base.metadata.tables.values())):
                table.drop(bind=connection, checkfirst=True)
        engine.dispose()


@pytest.fixture
def authenticated_test_context(test_db):
    user = test_db.query(User).filter(User.clerk_user_id == "user_test_admin").one()
    workspace = test_db.query(Workspace).one()
    return AuthContext(user=user, workspace_id=workspace.id, role="ADMIN")


@pytest.fixture(autouse=True)
def install_test_dependencies(test_db, authenticated_test_context):
    def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: authenticated_test_context
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    test_client = TestClient(app)
    yield test_client
