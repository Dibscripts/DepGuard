"""Add Clerk identity mapping and workspace ownership.

Revision ID: 20261224_0001
Revises:
"""
import os
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect, text

revision: str = "20261224_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_column(table: str, column: str) -> bool:
    return column in {item["name"] for item in inspect(op.get_bind()).get_columns(table)}


def _add_column_if_missing(table: str, column: sa.Column) -> None:
    if not _has_column(table, column.name):
        op.add_column(table, column)


def _ensure_foreign_key(table: str, column: str, target: str, name: str) -> None:
    existing = inspect(op.get_bind()).get_foreign_keys(table)
    if any(item.get("constrained_columns") == [column] for item in existing):
        return
    op.create_foreign_key(name, table, target, [column], ["id"], ondelete="CASCADE" if column == "workspace_id" else "RESTRICT")


def _create_missing_legacy_tables() -> None:
    inspector = inspect(op.get_bind())
    if not inspector.has_table("workspaces"):
        op.create_table(
            "workspaces",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("name", sa.String(100), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        )
    if not inspector.has_table("users"):
        op.create_table(
            "users",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("clerk_user_id", sa.String(255), nullable=False, unique=True),
            sa.Column("email", sa.String(320), nullable=True),
            sa.Column("display_name", sa.String(255), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        )
    if not inspector.has_table("workspace_memberships"):
        op.create_table(
            "workspace_memberships",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("workspace_id", sa.Integer(), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("role", sa.String(20), nullable=False, server_default=sa.text("'MEMBER'")),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
            sa.UniqueConstraint("workspace_id", "user_id", name="uq_workspace_membership"),
        )
    if not inspector.has_table("projects"):
        op.create_table(
            "projects",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("name", sa.String(100), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("repository_url", sa.String(500), nullable=True),
            sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        )
    if not inspector.has_table("scans"):
        op.create_table(
            "scans",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("project_id", sa.Integer(), sa.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True),
            sa.Column("filename", sa.String(255), nullable=False),
            sa.Column("source_type", sa.String(20), nullable=False, server_default=sa.text("'UPLOAD'")),
            sa.Column("repository_url", sa.String(500), nullable=True),
            sa.Column("repository_branch", sa.String(255), nullable=True),
            sa.Column("status", sa.String(30), nullable=False, server_default=sa.text("'COMPLETED'")),
            sa.Column("total_dependencies", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("scanned_dependencies", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("skipped_dependencies", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("failed_dependencies", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("vulnerability_summary", sa.JSON(), nullable=True),
            sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        )
    if not inspector.has_table("scan_dependencies"):
        op.create_table(
            "scan_dependencies",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("scan_id", sa.Integer(), sa.ForeignKey("scans.id", ondelete="CASCADE"), nullable=False),
            sa.Column("package_name", sa.String(255), nullable=False),
            sa.Column("ecosystem", sa.String(50), nullable=False),
            sa.Column("declared_version", sa.String(255), nullable=False),
            sa.Column("dependency_type", sa.String(50), nullable=True),
            sa.Column("scan_status", sa.String(30), nullable=False),
            sa.Column("vulnerable", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("total_vulnerabilities", sa.Integer(), nullable=False, server_default=sa.text("0")),
            sa.Column("license", sa.String(255), nullable=True),
            sa.Column("license_category", sa.String(50), nullable=True),
            sa.Column("license_status", sa.String(30), nullable=False, server_default=sa.text("'SKIPPED'")),
            sa.Column("outdated_status", sa.String(30), nullable=False, server_default=sa.text("'SKIPPED'")),
            sa.Column("latest_version", sa.String(255), nullable=True),
        )
    if not inspector.has_table("vulnerability_findings"):
        op.create_table(
            "vulnerability_findings",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("dependency_id", sa.Integer(), sa.ForeignKey("scan_dependencies.id", ondelete="CASCADE"), nullable=False),
            sa.Column("vulnerability_id", sa.String(100), nullable=False),
            sa.Column("summary", sa.String(1000), nullable=True),
            sa.Column("severity", sa.String(30), nullable=False, server_default=sa.text("'UNKNOWN'")),
            sa.Column("aliases", sa.JSON(), nullable=True),
            sa.Column("published", sa.DateTime(), nullable=True),
            sa.Column("modified", sa.DateTime(), nullable=True),
            sa.Column("affected_versions", sa.JSON(), nullable=True),
            sa.Column("advisory_references", sa.JSON(), nullable=True),
        )
    if not inspector.has_table("settings"):
        op.create_table(
            "settings",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("workspace_name", sa.String(100), nullable=False, server_default=sa.text("'My Workspace'")),
            sa.Column("workspace_description", sa.Text(), nullable=True),
            sa.Column("theme", sa.String(20), nullable=False, server_default=sa.text("'system'")),
            sa.Column("max_file_size_mb", sa.Integer(), nullable=False, server_default=sa.text("1")),
            sa.Column("enable_npm", sa.Boolean(), nullable=False, server_default=sa.text("1")),
            sa.Column("enable_pypi", sa.Boolean(), nullable=False, server_default=sa.text("1")),
            sa.Column("updated_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        )


def upgrade() -> None:
    admin_clerk_id = os.getenv("INITIAL_ADMIN_CLERK_USER_ID", "").strip()
    if not admin_clerk_id:
        raise RuntimeError("Set INITIAL_ADMIN_CLERK_USER_ID to the Clerk user ID of the first Admin before running this migration.")

    bind = op.get_bind()
    # Create the legacy schema only on a clean database. Existing tables and rows
    # remain untouched until the ownership columns are backfilled below.
    _create_missing_legacy_tables()

    _add_column_if_missing("projects", sa.Column("workspace_id", sa.Integer(), nullable=True))
    _add_column_if_missing("projects", sa.Column("owner_user_id", sa.Integer(), nullable=True))
    _add_column_if_missing("scans", sa.Column("workspace_id", sa.Integer(), nullable=True))
    _add_column_if_missing("scans", sa.Column("created_by_user_id", sa.Integer(), nullable=True))
    _add_column_if_missing("settings", sa.Column("workspace_id", sa.Integer(), nullable=True))

    workspace_name = "DepGuard Workspace"
    if inspect(bind).has_table("settings"):
        existing_name = bind.execute(text("SELECT workspace_name FROM settings ORDER BY id LIMIT 1")).scalar()
        if existing_name and str(existing_name).strip():
            workspace_name = str(existing_name).strip()[:100]

    bind.execute(text("INSERT INTO workspaces (id, name) SELECT 1, :name WHERE NOT EXISTS (SELECT 1 FROM workspaces WHERE id = 1)"), {"name": workspace_name})
    bind.execute(text("INSERT INTO users (clerk_user_id, is_active) SELECT :clerk_id, 1 WHERE NOT EXISTS (SELECT 1 FROM users WHERE clerk_user_id = :clerk_id)"), {"clerk_id": admin_clerk_id})
    admin_user_id = bind.execute(text("SELECT id FROM users WHERE clerk_user_id = :clerk_id"), {"clerk_id": admin_clerk_id}).scalar_one()
    bind.execute(text("INSERT INTO workspace_memberships (workspace_id, user_id, role) SELECT 1, :user_id, 'ADMIN' WHERE NOT EXISTS (SELECT 1 FROM workspace_memberships WHERE workspace_id = 1 AND user_id = :user_id)"), {"user_id": admin_user_id})

    bind.execute(text("UPDATE projects SET workspace_id = 1 WHERE workspace_id IS NULL"))
    bind.execute(text("UPDATE projects SET owner_user_id = :user_id WHERE owner_user_id IS NULL"), {"user_id": admin_user_id})
    bind.execute(text("UPDATE scans SET workspace_id = 1 WHERE workspace_id IS NULL"))
    bind.execute(text("UPDATE scans SET created_by_user_id = :user_id WHERE created_by_user_id IS NULL"), {"user_id": admin_user_id})
    bind.execute(text("UPDATE settings SET workspace_id = 1 WHERE workspace_id IS NULL"))

    for table, column in (("projects", "workspace_id"), ("projects", "owner_user_id"), ("scans", "workspace_id"), ("scans", "created_by_user_id"), ("settings", "workspace_id")):
        if bind.execute(text(f"SELECT COUNT(*) FROM {table} WHERE {column} IS NULL")).scalar_one():
            raise RuntimeError(f"Could not backfill {table}.{column}; migration stopped before enforcing ownership constraints.")
        if _has_column(table, column):
            existing_type = sa.Integer()
            op.alter_column(table, column, existing_type=existing_type, nullable=False)

    indexes = {item["name"] for item in inspect(bind).get_indexes("projects")}
    if "ix_projects_workspace_id" not in indexes:
        op.create_index("ix_projects_workspace_id", "projects", ["workspace_id"])
    if "ix_projects_owner_user_id" not in indexes:
        op.create_index("ix_projects_owner_user_id", "projects", ["owner_user_id"])
    indexes = {item["name"] for item in inspect(bind).get_indexes("scans")}
    if "ix_scans_workspace_id" not in indexes:
        op.create_index("ix_scans_workspace_id", "scans", ["workspace_id"])
    if "ix_scans_created_by_user_id" not in indexes:
        op.create_index("ix_scans_created_by_user_id", "scans", ["created_by_user_id"])
    indexes = {item["name"] for item in inspect(bind).get_indexes("settings")}
    if "ix_settings_workspace_id" not in indexes:
        op.create_index("ix_settings_workspace_id", "settings", ["workspace_id"], unique=True)
    indexes = {item["name"] for item in inspect(bind).get_indexes("workspace_memberships")}
    if "ix_workspace_memberships_workspace_id" not in indexes:
        op.create_index("ix_workspace_memberships_workspace_id", "workspace_memberships", ["workspace_id"])
    if "ix_workspace_memberships_user_id" not in indexes:
        op.create_index("ix_workspace_memberships_user_id", "workspace_memberships", ["user_id"])

    _ensure_foreign_key("projects", "workspace_id", "workspaces", "fk_projects_workspace_id_workspaces")
    _ensure_foreign_key("projects", "owner_user_id", "users", "fk_projects_owner_user_id_users")
    _ensure_foreign_key("scans", "workspace_id", "workspaces", "fk_scans_workspace_id_workspaces")
    _ensure_foreign_key("scans", "created_by_user_id", "users", "fk_scans_created_by_user_id_users")
    _ensure_foreign_key("settings", "workspace_id", "workspaces", "fk_settings_workspace_id_workspaces")


def downgrade() -> None:
    bind = op.get_bind()
    for table, column, name in (
        ("settings", "workspace_id", "fk_settings_workspace_id_workspaces"),
        ("scans", "created_by_user_id", "fk_scans_created_by_user_id_users"),
        ("scans", "workspace_id", "fk_scans_workspace_id_workspaces"),
        ("projects", "owner_user_id", "fk_projects_owner_user_id_users"),
        ("projects", "workspace_id", "fk_projects_workspace_id_workspaces"),
    ):
        foreign_keys = inspect(bind).get_foreign_keys(table)
        match = next((item for item in foreign_keys if item.get("constrained_columns") == [column]), None)
        if match and match.get("name"):
            op.drop_constraint(match["name"], table, type_="foreignkey")
        indexes = {item["name"] for item in inspect(bind).get_indexes(table)}
        index_name = f"ix_{table}_{column}"
        if index_name in indexes:
            op.drop_index(index_name, table_name=table)
        if _has_column(table, column):
            op.drop_column(table, column)

    for column in ("workspace_id", "user_id"):
        index_name = f"ix_workspace_memberships_{column}"
        if index_name in {item["name"] for item in inspect(bind).get_indexes("workspace_memberships")}:
            op.drop_index(index_name, table_name="workspace_memberships")

    for table in ("workspace_memberships", "users", "workspaces"):
        if inspect(bind).has_table(table):
            op.drop_table(table)
