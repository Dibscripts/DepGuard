"""Separate personal workspaces from Admin management access.

Revision ID: 20261226_0007
Revises: 20261225_0006
"""

import os

from alembic import op
import sqlalchemy as sa


revision = "20261226_0007"
down_revision = "20261225_0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    admin_clerk_id = os.getenv("INITIAL_ADMIN_CLERK_USER_ID", "").strip()
    if not admin_clerk_id:
        raise RuntimeError("Set INITIAL_ADMIN_CLERK_USER_ID before applying this migration.")
    try:
        legacy_default_id = int(os.getenv("DEPGUARD_DEFAULT_WORKSPACE_ID", "1"))
    except ValueError as error:
        raise RuntimeError("DEPGUARD_DEFAULT_WORKSPACE_ID must be a positive integer.") from error
    if legacy_default_id <= 0:
        raise RuntimeError("DEPGUARD_DEFAULT_WORKSPACE_ID must be a positive integer.")

    inspector = sa.inspect(bind)
    if "owner_user_id" not in {column["name"] for column in inspector.get_columns("workspaces")}:
        op.add_column("workspaces", sa.Column("owner_user_id", sa.Integer(), nullable=True))
        op.create_foreign_key(
            "fk_workspaces_owner_user_id_users",
            "workspaces",
            "users",
            ["owner_user_id"],
            ["id"],
            ondelete="SET NULL",
        )
        op.create_index("ix_workspaces_owner_user_id", "workspaces", ["owner_user_id"])
    if "personal_workspace_id" not in {column["name"] for column in inspector.get_columns("users")}:
        op.add_column("users", sa.Column("personal_workspace_id", sa.Integer(), nullable=True))
        op.create_foreign_key(
            "fk_users_personal_workspace_id_workspaces",
            "users",
            "workspaces",
            ["personal_workspace_id"],
            ["id"],
            ondelete="SET NULL",
        )
        op.create_index("uq_users_personal_workspace_id", "users", ["personal_workspace_id"], unique=True)

    admin_user_id = bind.execute(
        sa.text("SELECT id FROM users WHERE clerk_user_id = :clerk_user_id"),
        {"clerk_user_id": admin_clerk_id},
    ).scalar_one_or_none()
    if admin_user_id is None:
        raise RuntimeError("The configured Admin account does not exist in the users table.")
    if bind.execute(
        sa.text("SELECT id FROM workspaces WHERE id = :workspace_id"),
        {"workspace_id": legacy_default_id},
    ).scalar_one_or_none() is None:
        raise RuntimeError("The configured legacy default workspace does not exist.")

    # The legacy default becomes the Admin account's personal workspace.
    bind.execute(
        sa.text("UPDATE workspaces SET owner_user_id = :admin_id WHERE id = :workspace_id"),
        {"admin_id": admin_user_id, "workspace_id": legacy_default_id},
    )
    bind.execute(
        sa.text("UPDATE users SET personal_workspace_id = :workspace_id WHERE id = :admin_id"),
        {"workspace_id": legacy_default_id, "admin_id": admin_user_id},
    )

    # Workspaces created after the initial shared workspace are managed by the
    # configured Admin. Their admin access will no longer require membership.
    bind.execute(
        sa.text("DELETE FROM workspace_memberships WHERE user_id = :admin_id AND workspace_id <> :default_id"),
        {"admin_id": admin_user_id, "default_id": legacy_default_id},
    )

    users = bind.execute(
        sa.text("SELECT id FROM users WHERE id <> :admin_id ORDER BY id"),
        {"admin_id": admin_user_id},
    ).scalars().all()
    for user_id in users:
        personal_id = bind.execute(
            sa.text("SELECT id FROM workspaces WHERE owner_user_id = :user_id ORDER BY id LIMIT 1"),
            {"user_id": user_id},
        ).scalar_one_or_none()
        if personal_id is None:
            bind.execute(
                sa.text("INSERT INTO workspaces (name, owner_user_id) VALUES ('Personal workspace', :user_id)"),
                {"user_id": user_id},
            )
            personal_id = bind.execute(
                sa.text("SELECT id FROM workspaces WHERE owner_user_id = :user_id ORDER BY id DESC LIMIT 1"),
                {"user_id": user_id},
            ).scalar_one()
        bind.execute(
            sa.text("UPDATE users SET personal_workspace_id = :workspace_id WHERE id = :user_id"),
            {"workspace_id": personal_id, "user_id": user_id},
        )

        # Move the user's owned projects and their scans out of the legacy
        # shared workspace. Preserve standalone scans initiated by that user.
        bind.execute(
            sa.text(
                "UPDATE projects SET workspace_id = :personal_id "
                "WHERE workspace_id = :default_id AND owner_user_id = :user_id"
            ),
            {"personal_id": personal_id, "default_id": legacy_default_id, "user_id": user_id},
        )
        bind.execute(
            sa.text(
                "UPDATE scans SET workspace_id = :personal_id WHERE workspace_id = :default_id AND ("
                "(project_id IS NULL AND created_by_user_id = :user_id) OR "
                "project_id IN (SELECT id FROM projects WHERE workspace_id = :personal_id AND owner_user_id = :user_id))"
            ),
            {"personal_id": personal_id, "default_id": legacy_default_id, "user_id": user_id},
        )

        # Copy the old workspace scan settings into the new personal workspace.
        bind.execute(
            sa.text(
                "INSERT INTO settings (workspace_id, workspace_name, workspace_description, theme, max_file_size_mb, enable_npm, enable_pypi) "
                "SELECT :personal_id, 'Personal workspace', workspace_description, theme, max_file_size_mb, enable_npm, enable_pypi "
                "FROM settings WHERE workspace_id = :default_id "
                "AND NOT EXISTS (SELECT 1 FROM settings WHERE workspace_id = :personal_id)"
            ),
            {"personal_id": personal_id, "default_id": legacy_default_id},
        )
        bind.execute(
            sa.text(
                "INSERT INTO settings (workspace_id, workspace_name, theme, max_file_size_mb, enable_npm, enable_pypi) "
                "SELECT :personal_id, 'Personal workspace', 'system', 1, 1, 1 "
                "WHERE NOT EXISTS (SELECT 1 FROM settings WHERE workspace_id = :personal_id)"
            ),
            {"personal_id": personal_id},
        )
        bind.execute(
            sa.text(
                "INSERT INTO workspace_memberships (workspace_id, user_id, role) "
                "SELECT :personal_id, :user_id, 'MEMBER' WHERE NOT EXISTS ("
                "SELECT 1 FROM workspace_memberships WHERE workspace_id = :personal_id AND user_id = :user_id)"
            ),
            {"personal_id": personal_id, "user_id": user_id},
        )

    # Only memberships backed by an accepted invitation remain in the legacy
    # default workspace. Migration 0006 added every account there implicitly.
    bind.execute(
        sa.text(
            "DELETE FROM workspace_memberships WHERE workspace_id = :default_id AND user_id <> :admin_id "
            "AND NOT EXISTS (SELECT 1 FROM workspace_invitations invitation "
            "WHERE invitation.workspace_id = :default_id AND invitation.accepted_by_user_id = workspace_memberships.user_id "
            "AND invitation.status = 'ACCEPTED')"
        ),
        {"default_id": legacy_default_id, "admin_id": admin_user_id},
    )


def downgrade() -> None:
    # The migration moves existing projects and scans into personal workspaces;
    # reversing it would merge independently owned data back into one workspace.
    pass
