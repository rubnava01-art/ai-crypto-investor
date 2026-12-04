"""Tienda (2026-12-03) — nueva tabla store_products.

Revision ID: t20261203a01
Revises: c20261202a01
Create Date: 2026-12-03

Storefront de la Tienda: productos/servicios publicables (slug único,
categoría, tipo, imágenes, estado activo/borrador, SEO, URL externa y
vínculo de servicio). Modelo NUEVO (StoreProduct): NO se reutiliza
InventoryItem — le faltan categoría, tipo, imágenes, estado/draft,
slug, SEO, URL externa y servicio, y está atado a movimientos de
stock + el índice "Hoy" de stock bajo; mezclar publicación de
escaparate con control interno de stock contaminaría ambos.

Por qué esta migración no es un simple create_table (hallazgo al
verificar en BD virgen): la migración baseline f3a2c91d7b4e recorre
Base.metadata.tables y crea TODA tabla que falta desde el modelo —
así que store_products ya existe cuando esta migración corre — pero
_create_table_from_model solo copia columnas + PK + FKs + uniques
con nombre, SIN índices planos y, verificado en SQLite, SIN la
unique de slug. Por eso el upgrade asegura en todos los casos:
tabla, unique uq_store_products_slug e índices ix_* (patrón de
guardia "solo si falta" de c20261202a01 / f1a5e6c7d8b9).

Downgrade: borra la tabla si existe. La siembra de ofertas reales NO
va en esta migración: sigue el precedente de seed_academy_catalog
(función de arranque en main.seed_demo_data, idempotente por slug).
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 't20261203a01'
down_revision: Union[str, None] = 'c20261202a01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

INDEXES = (
    ("ix_store_products_slug", ["slug"]),
    ("ix_store_products_status", ["status"]),
    ("ix_store_products_category", ["category"]),
)


def _has_slug_unique(conn) -> bool:
    for uq in sa.inspect(conn).get_unique_constraints("store_products"):
        if uq.get("column_names") == ["slug"]:
            return True
    return False


def _has_duplicate_slugs(conn) -> bool:
    return bool(
        conn.execute(
            sa.text(
                "SELECT COUNT(*) FROM (SELECT slug FROM store_products "
                "GROUP BY slug HAVING COUNT(*) > 1) AS dup"
            )
        ).scalar()
    )


def _ensure_unique_and_indexes(conn) -> None:
    if not _has_slug_unique(conn):
        if _has_duplicate_slugs(conn):
            print(
                "tienda: WARNING duplicate slugs exist, NOT adding "
                "uq_store_products_slug (fix data first)"
            )
        else:
            print("tienda: creating unique uq_store_products_slug")
            if conn.dialect.name == "sqlite":
                with op.batch_alter_table("store_products") as batch_op:
                    batch_op.create_unique_constraint(
                        "uq_store_products_slug", ["slug"]
                    )
            else:
                op.create_unique_constraint(
                    "uq_store_products_slug", "store_products", ["slug"]
                )
    else:
        print("tienda: unique uq_store_products_slug already exists, skipping")
    existing_indexes = {
        ix["name"] for ix in sa.inspect(conn).get_indexes("store_products") if ix["name"]
    }
    for name, columns in INDEXES:
        if name not in existing_indexes:
            print(f"tienda: creating index {name} on store_products({', '.join(columns)})")
            op.create_index(name, "store_products", columns)
        else:
            print(f"tienda: index {name} already exists, skipping")


def upgrade() -> None:
    conn = op.get_bind()
    if "store_products" not in sa.inspect(conn).get_table_names():
        print("tienda: creating table store_products")
        op.create_table(
            'store_products',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('slug', sa.String(length=100), nullable=False),
            sa.Column('name', sa.String(length=200), nullable=False),
            sa.Column('description', sa.Text(), nullable=False),
            sa.Column('type', sa.String(length=16), nullable=False),
            sa.Column('price_cents', sa.Integer(), nullable=True),
            sa.Column('currency', sa.String(length=3), nullable=False),
            sa.Column('sku', sa.String(length=64), nullable=False),
            sa.Column('stock', sa.Integer(), nullable=True),
            sa.Column('available', sa.Boolean(), nullable=False),
            sa.Column('category', sa.String(length=100), nullable=False),
            sa.Column('images', sa.JSON(), nullable=False),
            sa.Column('main_image', sa.String(length=500), nullable=True),
            sa.Column('status', sa.String(length=16), nullable=False),
            sa.Column('seo_title', sa.String(length=200), nullable=False),
            sa.Column('seo_description', sa.String(length=300), nullable=False),
            sa.Column('external_url', sa.String(length=512), nullable=True),
            sa.Column('servicio', sa.String(length=32), nullable=True),
            sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
            sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('slug', name='uq_store_products_slug'),
        )
    else:
        print("tienda: table store_products already exists, ensuring constraints/indexes")
    _ensure_unique_and_indexes(conn)


def downgrade() -> None:
    conn = op.get_bind()
    if "store_products" in sa.inspect(conn).get_table_names():
        print("tienda: dropping table store_products")
        op.drop_table('store_products')
    else:
        print("tienda: table store_products already gone, skipping")
