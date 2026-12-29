"""Require an explicit owner grant before Admin access to a personal workspace."""

from alembic import op
import sqlalchemy as sa


revision = "20261226_0009"
down_revision = "20261226_0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("workspaces", sa.Column("admin_access_granted_at", sa.DateTime(), nullable=True))


def downgrade() -> None:
    op.drop_column("workspaces", "admin_access_granted_at")
