"""Nukitch 2026-12-03 (N2, agente backend) — tabla login_lockouts.

Revision ID: d3c41203a01
Revises: t20261203a01
Create Date: 2026-12-03

El bloqueo de login por cuenta vivía solo en memoria y se evaporaba
en cada reinicio del tier gratuito (cold start): 10 intentos nuevos
por arranque. Esta tabla lo hace persistente: una fila por usuario
con la lista de fallos (JSON, instantes epoch) y el instante de fin
de bloqueo (o NULL).

- username (PK), failures_json TEXT, locked_until FLOAT NULL.
- Guardia "solo si falta" (patrón c20261202a01 / f1a5e6c7d8b9):
  segura sobre BD fresca y sobre BD existente donde create_all ya
  creó la tabla. Downgrade: borra la tabla si existe.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd3c41203a01'
down_revision: Union[str, None] = 't20261203a01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    if "login_lockouts" not in sa.inspect(conn).get_table_names():
        print("login-lockouts: creating table login_lockouts")
        op.create_table(
            "login_lockouts",
            sa.Column("username", sa.String(64), primary_key=True),
            sa.Column("failures_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("locked_until", sa.Float(), nullable=True),
        )
    else:
        print("login-lockouts: table login_lockouts already exists, skipping")


def downgrade() -> None:
    conn = op.get_bind()
    if "login_lockouts" in sa.inspect(conn).get_table_names():
        print("login-lockouts: dropping table login_lockouts")
        op.drop_table("login_lockouts")
    else:
        print("login-lockouts: table login_lockouts does not exist, skipping")
