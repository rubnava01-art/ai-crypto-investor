"""Corrida agentes 2026-12-02 (B6, A2-8) — índices compuestos del panel "Hoy".

Revision ID: c20261202a01
Revises: a51b00000008
Create Date: 2026-12-02

- ix_business_tasks_done_due (business_tasks.done, due_date)
- ix_invoices_status_due (invoices.status, due_date)
- ix_inventory_items_min_qty (inventory_items.min_stock, quantity)
- ix_crm_reminders_done_remind (crm_reminders.done, remind_date)

Son los filtros exactos que dispara /api/dashboard/hoy en cada carga
del Inicio. Único cambio de esquema de la corrida: solo índices, sin
columnas nuevas.

Verificación A2-11 (misma corrida): users.username YA tiene índice
único — UniqueConstraint('username') en la migración inicial
fb071ea13a34 (create_table users) y unique=True en el modelo — así
que esta migración no añade nada para users.

Guardia "solo si falta" (patrón f1a5e6c7d8b9 / 56dab982680f): segura
sobre BD fresca y sobre BD existente donde create_all ya creó el
índice. Downgrade: borra los 4 índices si existen.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c20261202a01'
down_revision: Union[str, None] = 'a51b00000008'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

INDEXES = (
    ("business_tasks", "ix_business_tasks_done_due", ["done", "due_date"]),
    ("invoices", "ix_invoices_status_due", ["status", "due_date"]),
    ("inventory_items", "ix_inventory_items_min_qty", ["min_stock", "quantity"]),
    ("crm_reminders", "ix_crm_reminders_done_remind", ["done", "remind_date"]),
)


def _index_names(conn, table: str) -> set[str]:
    return {
        ix["name"] for ix in sa.inspect(conn).get_indexes(table) if ix["name"]
    }


def upgrade() -> None:
    conn = op.get_bind()
    for table, name, columns in INDEXES:
        if name not in _index_names(conn, table):
            print(f"hoy-indices: creating index {name} on {table}({', '.join(columns)})")
            op.create_index(name, table, columns)
        else:
            print(f"hoy-indices: index {name} already exists, skipping")


def downgrade() -> None:
    conn = op.get_bind()
    for table, name, _columns in INDEXES:
        if name in _index_names(conn, table):
            print(f"hoy-indices: dropping index {name} on {table}")
            op.drop_index(name, table_name=table)
