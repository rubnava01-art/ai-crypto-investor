"""create curso_progreso table (certificado solo con progreso en servidor, 2026-12-22)

Revision ID: p20261222a01
Revises: c20261221a01
Create Date: 2026-12-22

Arreglo del hallazgo Nukitch 2026-12-22: la emisión del certificado
verificable confiaba en lesson_ids/confirmed del cliente. La tabla
`curso_progreso` guarda el progreso por usuario/curso/lección en el
servidor y la emisión valida contra ella.

Startup requirement: el Dockerfile ya corre `alembic upgrade head`
al arrancar, así que el próximo despliegue la aplica sola. La
migración se guarda por existencia de tabla (segura si create_all
la creó antes en una BD fresca), mismo patrón que c20261221a01.
Sin variables de entorno nuevas.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'p20261222a01'
down_revision: Union[str, None] = 'c20261221a01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    if 'curso_progreso' in sa.inspect(conn).get_table_names():
        indices = {i['name'] for i in sa.inspect(conn).get_indexes('curso_progreso')}
        if 'ix_curso_progreso_user_course' not in indices:
            op.create_index(
                'ix_curso_progreso_user_course', 'curso_progreso',
                ['user_id', 'course_slug'],
            )
        return
    op.create_table(
        'curso_progreso',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column(
            'user_id',
            sa.Integer(),
            sa.ForeignKey('users.id', ondelete='CASCADE'),
            nullable=False,
        ),
        sa.Column('course_slug', sa.String(length=120), nullable=False),
        sa.Column('lesson_id', sa.String(length=80), nullable=False),
        sa.Column('completed', sa.Boolean(), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'user_id', 'course_slug', 'lesson_id',
            name='uq_curso_progreso_user_course_lesson',
        ),
    )
    op.create_index(
        'ix_curso_progreso_user_course', 'curso_progreso',
        ['user_id', 'course_slug'],
    )


def downgrade() -> None:
    conn = op.get_bind()
    if 'curso_progreso' not in sa.inspect(conn).get_table_names():
        return
    indices = {i['name'] for i in sa.inspect(conn).get_indexes('curso_progreso')}
    if 'ix_curso_progreso_user_course' in indices:
        op.drop_index('ix_curso_progreso_user_course', table_name='curso_progreso')
    op.drop_table('curso_progreso')
