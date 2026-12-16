"""Diplomado de Inteligencia Artificial (2026-12-14, orden de Rubén).

El diplomado entra al catálogo como kind "diplomado" con precio en un
solo lugar (DIPLOMADO_PRICE_USD), compra pagada en el checkout de
Square (link real de Rubén, 2026-12-16) y el certificado descrito
con honestidad: de finalización, no acreditado.
El contenido (módulos/lecciones) vive en el frontend; aquí se prueba
el producto del catálogo, el filtro por kind y que el detalle no
inventa incluidos ni ahorros.
"""
from decimal import Decimal

from app.api.academy import (
    DIPLOMADO_PRICE_USD,
    DIPLOMADO_SLUG,
    DIPLOMADO_SQUARE_URL,
    KINDS,
    seed_academy_catalog,
)
from app.core.security import create_guest_token


def _guest_headers() -> dict:
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def _diplomado(client, headers=None):
    r = client.get("/api/academy/courses?kind=diplomado", headers=headers or {})
    assert r.status_code == 200, r.text
    rows = r.json()
    assert len(rows) == 1
    return rows[0]


def test_diplomado_kind_registrado():
    assert "diplomado" in KINDS


def test_diplomado_en_catalogo_con_precio_unico(client, admin_headers):
    d = _diplomado(client, admin_headers)
    assert d["slug"] == DIPLOMADO_SLUG
    assert d["kind"] == "diplomado"
    assert d["title"] == "Diplomado de Inteligencia Artificial"
    # Precio módico/simbólico fijado en un solo lugar del backend.
    assert d["price_usd"] == DIPLOMADO_PRICE_USD == "49.99"
    assert Decimal(d["price_usd"]) > 0
    # Checkout real de Square (link de Rubén 2026-12-16), no inventado.
    assert d["buy_url"] == DIPLOMADO_SQUARE_URL == "https://square.link/u/ij3U3liY"
    assert "Square" in d["delivery_note"]
    assert "recibo" in d["delivery_note"]
    # Honestidad: certificado de finalización, no título acreditado.
    assert "no es un título acreditado" in d["description"]


def test_diplomado_visible_para_invitado(client):
    # Mismo patrón de acceso que el resto del catálogo (guest_read_guard).
    d = _diplomado(client, _guest_headers())
    assert d["students_count"] is None  # F4-5: alumnos solo admin


def test_diplomado_detalle_sin_inventar(client, admin_headers):
    d = _diplomado(client, admin_headers)
    r = client.get(f"/api/academy/courses/{d['id']}", headers=admin_headers)
    assert r.status_code == 200, r.text
    det = r.json()
    # No incluye otros cursos del catálogo ni promete ahorro: sus
    # lecciones viven en el frontend, no son PDFs del Pack.
    assert det["includes"] == []
    assert det["savings_usd"] is None
    assert det["separate_total_usd"] is None
    assert det["downloads"] == []
    # Relacionados reales del catálogo, nunca él mismo.
    assert all(rel["id"] != d["id"] for rel in det["related"])


def test_diplomado_no_rompe_pack_ni_ebooks(client, admin_headers):
    r = client.get("/api/academy/courses?kind=ebook", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert len(r.json()) == 6  # el Pack sigue siendo exactamente 6


def test_kind_invalido_sigue_422(client):
    r = client.get("/api/academy/courses?kind=doctorado", headers=_guest_headers())
    assert r.status_code == 422


def test_seed_sincroniza_checkout_square_en_fila_existente(client, admin_headers):
    # Producción ya tenía la fila del diplomado con buy_url vacío
    # (era de solicitud de orden): el seed debe sincronizar el
    # checkout de Square sin tocar el precio que fije el admin.
    from app.models.tables import Course
    from tests.conftest import TestingSession

    db = TestingSession()
    try:
        row = db.query(Course).filter(Course.slug == DIPLOMADO_SLUG).one()
        row.buy_url = ""
        row.delivery_note = "Compra por solicitud de orden en /contacto."
        row.price_usd = Decimal("49.99")
        db.commit()

        seed_academy_catalog(db)

        db.expire_all()
        row = db.query(Course).filter(Course.slug == DIPLOMADO_SLUG).one()
        assert row.buy_url == DIPLOMADO_SQUARE_URL
        assert "Square" in row.delivery_note
        assert row.price_usd == Decimal("49.99")
    finally:
        db.close()


def test_seed_tienda_sincroniza_square_en_producto_existente(client, admin_headers):
    # La fila de Tienda del diplomado nació sin external_url: el seed
    # debe sincronizar el checkout de Square en el producto existente.
    from app.api.tienda import seed_store_products
    from app.models.tables import StoreProduct
    from tests.conftest import TestingSession

    db = TestingSession()
    try:
        row = db.query(StoreProduct).filter(StoreProduct.slug == DIPLOMADO_SLUG).one()
        row.external_url = None
        row.description = "Sin checkout."
        db.commit()

        seed_store_products(db)
        db.commit()

        db.expire_all()
        row = db.query(StoreProduct).filter(StoreProduct.slug == DIPLOMADO_SLUG).one()
        assert row.external_url == DIPLOMADO_SQUARE_URL
        assert "Square" in row.description
        assert row.price_cents == 4999
    finally:
        db.close()
