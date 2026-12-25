"""add_profile_streak_date_and_preferences

Revision ID: 440e622688a6
Revises: bf8fcc6c247a
Create Date: 2026-12-25 13:34:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "440e622688a6"
down_revision: str | None = "bf8fcc6c247a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("user_profiles", schema=None) as batch_op:
        batch_op.add_column(sa.Column("last_active_date", sa.Date(), nullable=True))
        batch_op.add_column(
            sa.Column(
                "preferences_json",
                sa.JSON(),
                server_default=sa.text("'{}'"),
                nullable=False,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("user_profiles", schema=None) as batch_op:
        batch_op.drop_column("preferences_json")
        batch_op.drop_column("last_active_date")
