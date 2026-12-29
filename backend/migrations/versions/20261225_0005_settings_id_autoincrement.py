"""Make settings IDs auto-increment for workspace creation.

Revision ID: 20261225_0005
Revises: 20261224_0004
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261225_0005"
down_revision: Union[str, None] = "20261224_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "settings",
        "id",
        existing_type=sa.Integer(),
        existing_nullable=False,
        existing_server_default=None,
        autoincrement=True,
    )


def downgrade() -> None:
    op.alter_column(
        "settings",
        "id",
        existing_type=sa.Integer(),
        existing_nullable=False,
        existing_server_default=None,
        autoincrement=False,
    )
