"""Use one configured Admin and auto-join other accounts as Members.

Revision ID: 20261225_0006
Revises: 20261225_0005
"""

import os

from alembic import op
import sqlalchemy as sa


revision = "20261225_0006"
down_revision = "20261225_0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    admin_clerk_user_id = os.getenv("INITIAL_ADMIN_CLERK_USER_ID", "").strip()
    if not admin_clerk_user_id:
        raise RuntimeError("Set INITIAL_ADMIN_CLERK_USER_ID to the sole DepGuard Admin Clerk user ID.")

    try:
        default_workspace_id = int(os.getenv("DEPGUARD_DEFAULT_WORKSPACE_ID", "1"))
    except ValueError as error:
        raise RuntimeError("DEPGUARD_DEFAULT_WORKSPACE_ID must be a positive integer.") from error
    if default_workspace_id <= 0:
        raise RuntimeError("DEPGUARD_DEFAULT_WORKSPACE_ID must be a positive integer.")

    bind = op.get_bind()
    admin_user_id = bind.execute(
        sa.text("SELECT id FROM users WHERE clerk_user_id = :clerk_user_id"),
        {"clerk_user_id": admin_clerk_user_id},
    ).scalar_one_or_none()
    if admin_user_id is None:
        raise RuntimeError("The configured DepGuard Admin must already exist in the users table.")

    if bind.execute(
        sa.text("SELECT id FROM workspaces WHERE id = :workspace_id"),
        {"workspace_id": default_workspace_id},
    ).scalar_one_or_none() is None:
        raise RuntimeError("The configured default DepGuard workspace does not exist.")

    # Make the configured account the only Admin identity in every existing
    # workspace. Keep all existing workspace, project, scan, and audit rows.
    bind.execute(
        sa.text("UPDATE workspace_memberships SET role = 'MEMBER' WHERE user_id <> :admin_user_id"),
        {"admin_user_id": admin_user_id},
    )
    bind.execute(
        sa.text("UPDATE workspace_memberships SET role = 'ADMIN' WHERE user_id = :admin_user_id"),
        {"admin_user_id": admin_user_id},
    )
    bind.execute(
        sa.text(
            "INSERT INTO workspace_memberships (workspace_id, user_id, role) "
            "SELECT workspaces.id, :admin_user_id, 'ADMIN' FROM workspaces "
            "LEFT JOIN workspace_memberships ON workspace_memberships.workspace_id = workspaces.id "
            "AND workspace_memberships.user_id = :admin_user_id "
            "WHERE workspace_memberships.id IS NULL"
        ),
        {"admin_user_id": admin_user_id},
    )

    # Every existing account can use the primary workspace. New accounts get
    # the same membership from get_authenticated_user during sign-in.
    bind.execute(
        sa.text(
            "INSERT INTO workspace_memberships (workspace_id, user_id, role) "
            "SELECT :workspace_id, users.id, "
            "CASE WHEN users.id = :admin_user_id THEN 'ADMIN' ELSE 'MEMBER' END "
            "FROM users LEFT JOIN workspace_memberships "
            "ON workspace_memberships.workspace_id = :workspace_id "
            "AND workspace_memberships.user_id = users.id "
            "WHERE workspace_memberships.id IS NULL"
        ),
        {"workspace_id": default_workspace_id, "admin_user_id": admin_user_id},
    )


def downgrade() -> None:
    # Membership and role changes are intentionally kept: restoring prior
    # Admin grants would contradict the configured single-Admin policy.
    pass
