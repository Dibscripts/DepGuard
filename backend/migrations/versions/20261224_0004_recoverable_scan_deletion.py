"""Add recoverable scan deletion fields.

Revision ID: 20261224_0004
Revises: 20261224_0003
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261224_0004"
down_revision: Union[str, None] = "20261224_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("scans", sa.Column("deleted_at", sa.DateTime(), nullable=True))
    op.add_column("scans", sa.Column("deleted_by_user_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_scans_deleted_by_user_id_users",
        "scans",
        "users",
        ["deleted_by_user_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_scans_deleted_by_user_id", "scans", ["deleted_by_user_id"])
    op.create_index("ix_scans_workspace_deleted_at", "scans", ["workspace_id", "deleted_at"])


def downgrade() -> None:
    op.drop_index("ix_scans_workspace_deleted_at", table_name="scans")
    op.drop_index("ix_scans_deleted_by_user_id", table_name="scans")
    op.drop_constraint("fk_scans_deleted_by_user_id_users", "scans", type_="foreignkey")
    op.drop_column("scans", "deleted_by_user_id")
    op.drop_column("scans", "deleted_at")
