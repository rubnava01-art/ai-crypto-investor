"""Tienda (2026-12-03) — backend tests for the storefront module.

Uses ONLY the shared fixtures (client, admin_headers, viewer_headers)
and cleans up every product it creates: the suite shares one test DB
and the login endpoint is rate-limited (10/min per IP), so no extra
logins happen here.

Note: the app seeds the 11 real offers at startup (seed_store_products,
idempotent by slug), so the public list is never empty in these tests;
tests that need isolation use unique "t-" slugs and delete them after.
"""
import pytest

from app.api.tienda import SEED_PRODUCTS, seed_store_products
from app.database import get_db
from app.models.tables import StoreProduct

PUBLIC = "/api/tienda/products"
ADMIN = "/api/tienda/admin/products"
SEED_SLUGS = [entry[0] for entry in SEED_PRODUCTS]
BASE_CREATE = {
    "name": "Producto de prueba Tienda",
    "description": "Producto creado por el test, se borra al final.",
    "type": "producto",
    "price_cents": 1500,
    "category": "Pruebas",
}


@pytest.fixture()
def created_ids(client, admin_headers):
    """Track products created by a test; delete them all afterwards."""
    ids: list[int] = []
    yield ids
    for pid in ids:
        client.delete(f"{ADMIN}/{pid}", headers=admin_headers)


def _seed_session(app):
    """A raw session on the shared test DB (via the get_db override)."""
    return next(app.dependency_overrides[get_db]())


def _seed_count(app) -> int:
    db = _seed_session(app)
    try:
        return (
            db.query(StoreProduct)
            .filter(StoreProduct.slug.in_(SEED_SLUGS))
            .count()
        )
    finally:
        db.close()


def test_public_list_only_activo_and_seed_present(client):
    r = client.get(PUBLIC)
    assert r.status_code == 200, r.text
    rows = r.json()
    assert len(rows) == 12, rows  # 11 + Diplomado de IA (2026-12-14)
    assert all(row["status"] == "activo" for row in rows)
    slugs = {row["slug"] for row in rows}
    assert slugs == set(SEED_SLUGS)
    # Contract shape on one seed row.
    ebook = next(row for row in rows if row["slug"] == "manual-ia-para-emprendedores")
    assert ebook["name"] == "Manual de IA para Emprendedores"
    assert ebook["type"] == "producto"
    assert ebook["price_cents"] == 1999
    assert ebook["currency"] == "USD"
    assert ebook["stock"] is None
    assert ebook["available"] is True
    assert ebook["category"] == "Guías digitales"
    # Portada de marca sincronizada al arrancar (2026-12-17): el
    # producto ya no sale sin imagen.
    assert ebook["images"] == [
        "https://crypto-investor-web.onrender.com/productos/manual-ia-para-emprendedores.svg"
    ]
    assert ebook["main_image"] == (
        "https://crypto-investor-web.onrender.com/productos/manual-ia-para-emprendedores.svg"
    )
    assert ebook["external_url"] == "https://go.hotmart.com/B107872670I"
    assert ebook["servicio"] is None
    # Services: no price, no external URL, servicio set.
    servicio = next(row for row in rows if row["slug"] == "servicio-camisetas")
    assert servicio["type"] == "servicio"
    assert servicio["price_cents"] is None
    assert servicio["external_url"] is None
    assert servicio["servicio"] == "camisetas"
    # Academia: Square link only (PayPal excluded: 403 to automated checks).
    academia = next(row for row in rows if row["slug"] == "academia-de-negocios")
    assert academia["price_cents"] == 40000
    assert academia["external_url"] == "https://square.link/u/ewarbJoj"
    assert academia["category"] == "Academia"
    # Diplomado (2026-12-16): pago en el checkout de Square de Rubén,
    # precio derivado de DIPLOMADO_PRICE_USD ($49.99 → 4999).
    diplomado = next(row for row in rows if row["slug"] == "diplomado-inteligencia-artificial")
    assert diplomado["price_cents"] == 4999
    assert diplomado["external_url"] == "https://square.link/u/ij3U3liY"
    assert "Square" in diplomado["description"]


def test_public_detail_and_404(client):
    r = client.get(f"{PUBLIC}/whatsapp-vende")
    assert r.status_code == 200, r.text
    assert r.json()["external_url"] == "https://go.hotmart.com/R107890527U"
    r = client.get(f"{PUBLIC}/no-existe-este-slug")
    assert r.status_code == 404


def test_public_list_never_returns_borradores(client, admin_headers, created_ids):
    r = client.post(
        ADMIN,
        json={**BASE_CREATE, "slug": "t-borrador", "status": "borrador"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    created_ids.append(r.json()["id"])
    assert client.get(f"{PUBLIC}/t-borrador").status_code == 404
    slugs = {row["slug"] for row in client.get(PUBLIC).json()}
    assert "t-borrador" not in slugs
    # But the admin list DOES include it.
    admin_slugs = {row["slug"] for row in client.get(ADMIN, headers=admin_headers).json()}
    assert "t-borrador" in admin_slugs


def test_public_filters_q_and_category(client):
    r = client.get(PUBLIC, params={"q": "whatsapp"})
    assert r.status_code == 200, r.text
    assert [row["slug"] for row in r.json()] == ["whatsapp-vende"]
    # Case-insensitive, matches description too.
    r = client.get(PUBLIC, params={"q": "MARKETING"})
    assert {row["slug"] for row in r.json()} == {
        "manual-de-marketing-2027",
        "servicio-marketing",
    }
    r = client.get(PUBLIC, params={"category": "Servicios"})
    assert {row["slug"] for row in r.json()} == {
        "servicio-camisetas",
        "servicio-publicitario",
        "servicio-marketing",
    }
    r = client.get(PUBLIC, params={"category": "Guías digitales"})
    assert len(r.json()) == 7
    r = client.get(PUBLIC, params={"category": "No existe"})
    assert r.json() == []


def test_public_catalog_cache_hits_and_admin_mutation_invalidates(
    client, app, admin_headers, created_ids
):
    # Caché pública de 60 s (2026-12-17): una lectura repetida no vuelve
    # a la BD, pero cualquier mutación del admin la vacía al instante.
    r = client.post(
        ADMIN,
        json={**BASE_CREATE, "slug": "t-cache-catalogo"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    product_id = r.json()["id"]
    created_ids.append(product_id)

    warm = client.get(f"{PUBLIC}/t-cache-catalogo")
    assert warm.status_code == 200, warm.text
    assert warm.json()["description"] == BASE_CREATE["description"]

    db = _seed_session(app)
    try:
        row = db.query(StoreProduct).filter(StoreProduct.id == product_id).one()
        row.description = "Cambio directo en BD"
        db.commit()
    finally:
        db.close()

    cached = client.get(f"{PUBLIC}/t-cache-catalogo")
    assert cached.json()["description"] == BASE_CREATE["description"]

    updated = client.put(
        f"{ADMIN}/{product_id}",
        json={"price_cents": 2600},
        headers=admin_headers,
    )
    assert updated.status_code == 200, updated.text
    fresh = client.get(f"{PUBLIC}/t-cache-catalogo")
    assert fresh.json()["price_cents"] == 2600
    assert fresh.json()["description"] == "Cambio directo en BD"

    hidden = client.put(
        f"{ADMIN}/{product_id}",
        json={"status": "borrador"},
        headers=admin_headers,
    )
    assert hidden.status_code == 200, hidden.text
    assert client.get(f"{PUBLIC}/t-cache-catalogo").status_code == 404


def test_admin_crud(client, admin_headers, created_ids):
    # Create without slug: auto-generated from the name.
    r = client.post(ADMIN, json=BASE_CREATE, headers=admin_headers)
    assert r.status_code == 201, r.text
    row = r.json()
    created_ids.append(row["id"])
    assert row["slug"] == "producto-de-prueba-tienda"
    assert row["status"] == "activo"
    # Admin list includes it; public list too (activo).
    assert row["id"] in {p["id"] for p in client.get(ADMIN, headers=admin_headers).json()}
    assert client.get(f"{PUBLIC}/producto-de-prueba-tienda").status_code == 200
    # Update: price + status to borrador (drops out of the public list).
    r = client.put(
        f"{ADMIN}/{row['id']}",
        json={"price_cents": 2500, "status": "borrador"},
        headers=admin_headers,
    )
    assert r.status_code == 200, r.text
    assert r.json()["price_cents"] == 2500
    assert r.json()["status"] == "borrador"
    assert client.get(f"{PUBLIC}/producto-de-prueba-tienda").status_code == 404
    # Delete: hard delete, then 404 everywhere.
    r = client.delete(f"{ADMIN}/{row['id']}", headers=admin_headers)
    assert r.status_code == 204, r.text
    assert client.get(f"{ADMIN}/{row['id']}").status_code in (404, 405)
    assert client.delete(f"{ADMIN}/{row['id']}", headers=admin_headers).status_code == 404
    created_ids.remove(row["id"])


def test_slug_auto_unique_suffix(client, admin_headers, created_ids):
    r1 = client.post(ADMIN, json={**BASE_CREATE, "name": "Duplicado Slug"}, headers=admin_headers)
    r2 = client.post(ADMIN, json={**BASE_CREATE, "name": "Duplicado Slug"}, headers=admin_headers)
    assert r1.status_code == 201 and r2.status_code == 201, (r1.text, r2.text)
    assert r1.json()["slug"] == "duplicado-slug"
    assert r2.json()["slug"] == "duplicado-slug-2"
    created_ids.extend([r1.json()["id"], r2.json()["id"]])


def test_prueba_403_on_all_writes(client, viewer_headers, admin_headers, created_ids):
    # POST
    r = client.post(ADMIN, json={**BASE_CREATE, "slug": "t-prueba"}, headers=viewer_headers)
    assert r.status_code == 403, r.text
    # PUT + DELETE need an existing id: create one as admin first.
    r = client.post(ADMIN, json={**BASE_CREATE, "slug": "t-prueba-2"}, headers=admin_headers)
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    created_ids.append(pid)
    r = client.put(f"{ADMIN}/{pid}", json={"price_cents": 1}, headers=viewer_headers)
    assert r.status_code == 403, r.text
    r = client.delete(f"{ADMIN}/{pid}", headers=viewer_headers)
    assert r.status_code == 403, r.text
    # The row is untouched by the prueba attempts.
    assert client.get(f"{PUBLIC}/t-prueba-2").status_code == 200


def test_prueba_403_on_admin_list(client, viewer_headers):
    # A1 (auditoría): la lista admin es require_admin; prueba no la lee
    # (el panel carga la lista pública como vista de solo lectura).
    r = client.get(ADMIN, headers=viewer_headers)
    assert r.status_code == 403, r.text


def test_validation_errors(client, admin_headers, created_ids):
    # Bad slug format.
    r = client.post(
        ADMIN, json={**BASE_CREATE, "slug": "Bad Slug!"}, headers=admin_headers
    )
    assert r.status_code == 422, r.text
    # Negative price.
    r = client.post(
        ADMIN, json={**BASE_CREATE, "slug": "t-neg", "price_cents": -5}, headers=admin_headers
    )
    assert r.status_code == 422, r.text
    # Negative stock.
    r = client.post(
        ADMIN, json={**BASE_CREATE, "slug": "t-neg2", "stock": -1}, headers=admin_headers
    )
    assert r.status_code == 422, r.text
    # Bad image URL (not http(s)).
    r = client.post(
        ADMIN,
        json={**BASE_CREATE, "slug": "t-img", "images": ["ftp://x/y.png"]},
        headers=admin_headers,
    )
    assert r.status_code == 422, r.text
    # Too many images.
    r = client.post(
        ADMIN,
        json={
            **BASE_CREATE,
            "slug": "t-img2",
            "images": [f"https://example.com/{i}.png" for i in range(11)],
        },
        headers=admin_headers,
    )
    assert r.status_code == 422, r.text
    # Bad enum values.
    r = client.post(
        ADMIN, json={**BASE_CREATE, "slug": "t-enum", "type": "cosa"}, headers=admin_headers
    )
    assert r.status_code == 422, r.text
    r = client.post(
        ADMIN,
        json={**BASE_CREATE, "slug": "t-enum2", "servicio": "otro"},
        headers=admin_headers,
    )
    assert r.status_code == 422, r.text
    # Duplicate slug -> 409.
    r = client.post(ADMIN, json={**BASE_CREATE, "slug": "t-dup"}, headers=admin_headers)
    assert r.status_code == 201, r.text
    created_ids.append(r.json()["id"])
    r = client.post(ADMIN, json={**BASE_CREATE, "slug": "t-dup"}, headers=admin_headers)
    assert r.status_code == 409, r.text


def test_seed_idempotent(client, app):
    assert _seed_count(app) == 12  # 11 + Diplomado de IA (2026-12-14)
    db = _seed_session(app)
    try:
        assert seed_store_products(db) == 0
        assert seed_store_products(db) == 0
    finally:
        db.close()
    assert _seed_count(app) == 12  # 11 + Diplomado de IA (2026-12-14)
    # And the public list is unchanged after the double seed.
    assert len(client.get(PUBLIC).json()) == 12
