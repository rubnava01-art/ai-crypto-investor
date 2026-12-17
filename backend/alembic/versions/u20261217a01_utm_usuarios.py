"""add UTM columns to users (preparación Instagram/ManyChat, 2026-12-17)

Revision ID: u20261217a01
Revises: d3c41203a01
Create Date: 2026-12-17

Adds the nullable `utm_source`, `utm_medium`, `utm_campaign`,
`utm_content` and `utm_term` columns to the EXISTING users table: the
UTM parameters of the URL the visitor arrived with (first-touch in the
browser, e.g. an Instagram/ManyChat link), stored only when the
account is created so the admin can see which campaign brought each
registration. NULL means the person arrived without UTM (old accounts
and direct registrations).

Why this migration exists: SQLAlchemy create_all() only creates tables
that do not exist yet — it never adds columns to a table that already
exists. The Dockerfile already runs `alembic upgrade head` on boot,
so the next deploy applies it automatically.

The upgrade guards each column (only adds it when missing) so it is
safe on any database state, including a fresh database where create_all
may already have created the table with the columns (same pattern as
88f6de1c6bb9, requested_plan).
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'u20261217a01'
down_revision: Union[str, None] = 'd3c41203a01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_UTM_COLUMNS = (
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
)


def upgrade() -> None:
    conn = op.get_bind()
    existing = {c['name'] for c in sa.inspect(conn).get_columns('users')}
    for name in _UTM_COLUMNS:
        if name not in existing:
            op.add_column(
                'users', sa.Column(name, sa.String(length=120), nullable=True)
            )


def downgrade() -> None:
    conn = op.get_bind()
    existing = {c['name'] for c in sa.inspect(conn).get_columns('users')}
    for name in _UTM_COLUMNS:
        if name in existing:
            op.drop_column('users', name)
