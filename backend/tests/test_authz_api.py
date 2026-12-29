from app.core.auth import AuthContext, get_current_user
from app.models.identity import User, WorkspaceMembership
from app.models.project import Project
from app.models.scan import Scan
from app.main import app


def test_member_cannot_access_another_members_project(client, test_db):
    workspace_id = test_db.query(WorkspaceMembership).first().workspace_id
    member = User(clerk_user_id="user_second_member")
    test_db.add(member)
    test_db.flush()
    test_db.add(WorkspaceMembership(workspace_id=workspace_id, user_id=member.id, role="MEMBER"))
    test_db.commit()

    owned_by_admin = client.post("/projects/", json={"name": "Admin project"}).json()
    member_context = AuthContext(user=member, workspace_id=workspace_id, role="MEMBER")
    app.dependency_overrides[get_current_user] = lambda: member_context

    assert client.get(f"/projects/{owned_by_admin['id']}").status_code == 404
    assert client.get("/projects/").json() == []


def test_member_can_access_scans_for_an_owned_project(client, test_db):
    workspace_id = test_db.query(WorkspaceMembership).first().workspace_id
    member = User(clerk_user_id="user_project_member")
    test_db.add(member)
    test_db.flush()
    test_db.add(WorkspaceMembership(workspace_id=workspace_id, user_id=member.id, role="MEMBER"))
    project = Project(
        name="Member project",
        workspace_id=workspace_id,
        owner_user_id=member.id,
    )
    test_db.add(project)
    test_db.flush()
    scan = Scan(
        workspace_id=workspace_id,
        created_by_user_id=1,
        project_id=project.id,
        filename="package.json",
        source_type="UPLOAD",
        status="COMPLETED",
    )
    test_db.add(scan)
    test_db.commit()

    member_context = AuthContext(user=member, workspace_id=workspace_id, role="MEMBER")
    app.dependency_overrides[get_current_user] = lambda: member_context

    assert client.get(f"/scan-history/{scan.id}").status_code == 200


def test_member_cannot_change_workspace_settings(client, test_db):
    membership = test_db.query(WorkspaceMembership).first()
    member = User(clerk_user_id="user_settings_member")
    test_db.add(member)
    test_db.flush()
    test_db.add(WorkspaceMembership(workspace_id=membership.workspace_id, user_id=member.id, role="MEMBER"))
    test_db.commit()
    app.dependency_overrides[get_current_user] = lambda: AuthContext(
        user=member,
        workspace_id=membership.workspace_id,
        role="MEMBER",
    )

    response = client.put(
        "/settings/",
        json={
            "workspace_name": "Changed by member",
            "workspace_description": "",
            "theme": "system",
            "max_file_size_mb": 1,
            "enable_npm": True,
            "enable_pypi": True,
        },
    )
    assert response.status_code == 403
