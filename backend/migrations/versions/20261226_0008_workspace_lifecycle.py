"""Add safe workspace archive, recovery, and deletion lifecycle.

Revision ID: 20261226_0008
Revises: 20261226_0007
"""

from alembic import op
import sqlalchemy as sa


revision = "20261226_0008"
down_revision = "20261226_0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("workspaces", sa.Column("archived_at", sa.DateTime(), nullable=True))
    op.add_column("workspaces", sa.Column("deleted_at", sa.DateTime(), nullable=True))
    op.add_column("workspaces", sa.Column("delete_after", sa.DateTime(), nullable=True))
    op.add_column("workspaces", sa.Column("deleted_by_user_id", sa.Integer(), nullable=True))
    op.create_index("ix_workspaces_archived_at", "workspaces", ["archived_at"])
    op.create_index("ix_workspaces_deleted_at", "workspaces", ["deleted_at"])
    op.create_foreign_key(
        "fk_workspaces_deleted_by_user_id_users",
        "workspaces",
        "users",
        ["deleted_by_user_id"],
        ["id"],
        ondelete="SET NULL",
    )

    # This snapshot survives the workspace's cascading data deletion.
    op.create_table(
        "workspace_deletion_records",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("workspace_id", sa.Integer(), nullable=False),
        sa.Column("workspace_name", sa.String(length=100), nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=True),
        sa.Column("owner_clerk_user_id", sa.String(length=255), nullable=True),
        sa.Column("deleted_by_user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("deleted_by_clerk_user_id", sa.String(length=255), nullable=False),
        sa.Column("project_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("scan_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("member_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
    )
    op.create_index("ix_workspace_deletion_records_id", "workspace_deletion_records", ["id"])
    op.create_index("ix_workspace_deletion_records_workspace_id", "workspace_deletion_records", ["workspace_id"])


def downgrade() -> None:
    op.drop_index("ix_workspace_deletion_records_workspace_id", table_name="workspace_deletion_records")
    op.drop_index("ix_workspace_deletion_records_id", table_name="workspace_deletion_records")
    op.drop_table("workspace_deletion_records")
    op.drop_constraint("fk_workspaces_deleted_by_user_id_users", "workspaces", type_="foreignkey")
    op.drop_index("ix_workspaces_deleted_at", table_name="workspaces")
    op.drop_index("ix_workspaces_archived_at", table_name="workspaces")
    op.drop_column("workspaces", "deleted_by_user_id")
    op.drop_column("workspaces", "delete_after")
    op.drop_column("workspaces", "deleted_at")
    op.drop_column("workspaces", "archived_at")
