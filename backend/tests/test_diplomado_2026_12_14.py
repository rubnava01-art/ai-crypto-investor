"""Diplomado de Inteligencia Artificial (2026-12-14, orden de Rubén).

El diplomado entra al catálogo como kind "diplomado" con precio en un
solo lugar (DIPLOMADO_PRICE_USD), compra por el flujo actual de la
Tienda (solicitud vía /contacto, sin buy_url inventado) y el
certificado descrito con honestidad: de finalización, no acreditado.
El contenido (módulos/lecciones) vive en el frontend; aquí se prueba
el producto del catálogo, el filtro por kind y que el detalle no
inventa incluidos ni ahorros.
"""
from decimal import Decimal

from app.api.academy import DIPLOMADO_PRICE_USD, DIPLOMADO_SLUG, KINDS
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
    # Sin checkout inventado: la compra va por solicitud en /contacto.
    assert d["buy_url"] == ""
    assert "/contacto" in d["delivery_note"]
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
