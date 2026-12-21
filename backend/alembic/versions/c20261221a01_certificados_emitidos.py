"""create certificados_emitidos table (certificado profesional, 2026-12-21)

Revision ID: c20261221a01
Revises: u20261217a01
Create Date: 2026-12-21

Creates the `certificados_emitidos` table: the verifiable registry
behind the professional certificate (Rubén's order 2026-12-21). Each
real completion emits a unique public ID (GROW-IA-2026-XXXXXX) stored
here; the public /verificar page reads it by public ID only. The
admin preview never writes rows.

Why this migration exists: SQLAlchemy create_all() only creates tables
that do not exist yet, and production must gain the table through
Alembic like every other schema change. The Dockerfile already runs
`alembic upgrade head` on boot, so the next deploy applies it
automatically. The upgrade guards on table existence so it is safe on
a fresh database where create_all may have created it first (same
pattern as u20261217a01).
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c20261221a01'
down_revision: Union[str, None] = 'u20261217a01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    if 'certificados_emitidos' in sa.inspect(conn).get_table_names():
        return
    op.create_table(
        'certificados_emitidos',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('public_id', sa.String(length=32), nullable=False),
        sa.Column(
            'user_id',
            sa.Integer(),
            sa.ForeignKey('users.id', ondelete='CASCADE'),
            nullable=False,
        ),
        sa.Column('holder_name', sa.String(length=120), nullable=False),
        sa.Column('course_slug', sa.String(length=120), nullable=False),
        sa.Column('course_title', sa.String(length=200), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('issued_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            'revoked_by',
            sa.Integer(),
            sa.ForeignKey('users.id', ondelete='SET NULL'),
            nullable=True,
        ),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('public_id', name='uq_certificados_public_id'),
    )
    op.create_index(
        'ix_certificados_user_course',
        'certificados_emitidos',
        ['user_id', 'course_slug'],
    )
    op.create_index(
        'ix_certificados_status', 'certificados_emitidos', ['status']
    )
    op.create_index(
        'ix_certificados_emitidos_public_id',
        'certificados_emitidos',
        ['public_id'],
    )


def downgrade() -> None:
    conn = op.get_bind()
    if 'certificados_emitidos' in sa.inspect(conn).get_table_names():
        op.drop_table('certificados_emitidos')
