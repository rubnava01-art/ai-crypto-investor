"""Potencia Academia (2026-12-14): filtros/orden en servidor y detalle
con incluidos, relacionados y ahorro real del Pack.

Todo se calcula del catálogo real sembrado (9 productos): ningún dato
inventado. Logins desde los fixtures compartidos de conftest.
"""


def _courses(client, h, **params):
    r = client.get("/api/academy/courses", params=params, headers=h)
    assert r.status_code == 200, r.text
    return r.json()


def test_filter_by_kind(client, admin_headers):
    ebooks = _courses(client, admin_headers, kind="ebook")
    assert len(ebooks) == 6
    assert all(c["kind"] == "ebook" for c in ebooks)
    packs = _courses(client, admin_headers, kind="pack")
    assert [c["slug"] for c in packs] == ["pack-creador-completo"]
    guias = _courses(client, admin_headers, kind="guia")
    assert [c["slug"] for c in guias] == ["guia-comandos-prompts-visuales"]


def test_filter_invalid_kind_422(client, admin_headers):
    r = client.get("/api/academy/courses", params={"kind": "revista"}, headers=admin_headers)
    assert r.status_code == 422


def test_free_only(client, admin_headers):
    free = _courses(client, admin_headers, free_only="true")
    assert [c["slug"] for c in free] == ["guia-comandos-prompts-visuales"]
    assert free[0]["price_usd"] == "0.00"


def test_search_q_title_and_slug(client, admin_headers):
    by_title = _courses(client, admin_headers, q="whatsapp")
    assert [c["slug"] for c in by_title] == ["whatsapp-vende"]
    by_slug = _courses(client, admin_headers, q="MARCA-PERSONAL")
    assert [c["slug"] for c in by_slug] == ["marca-personal-rentable"]
    none = _courses(client, admin_headers, q="no-existe-esto")
    assert none == []


def test_sort_price_asc_desc_and_title(client, admin_headers):
    asc = _courses(client, admin_headers, sort="precio_asc")
    prices = [float(c["price_usd"]) for c in asc]
    assert prices == sorted(prices)
    assert asc[0]["price_usd"] == "0.00"
    assert asc[-1]["slug"] == "academia-habilidades-negocio"

    desc = _courses(client, admin_headers, sort="precio_desc")
    assert desc[0]["slug"] == "academia-habilidades-negocio"
    assert desc[-1]["price_usd"] == "0.00"

    by_title = _courses(client, admin_headers, sort="titulo")
    titles = [c["title"].lower() for c in by_title]
    assert titles == sorted(titles)


def test_sort_invalid_422(client, admin_headers):
    r = client.get("/api/academy/courses", params={"sort": "popularidad"}, headers=admin_headers)
    assert r.status_code == 422


def test_kind_and_sort_combine(client, admin_headers):
    rows = _courses(client, admin_headers, kind="ebook", sort="titulo")
    assert len(rows) == 6
    assert all(r["kind"] == "ebook" for r in rows)
    titles = [r["title"].lower() for r in rows]
    assert titles == sorted(titles)


def _detail(client, h, slug):
    courses = _courses(client, h)
    cid = next(c["id"] for c in courses if c["slug"] == slug)
    r = client.get(f"/api/academy/courses/{cid}", headers=h)
    assert r.status_code == 200, r.text
    return r.json()


def test_detail_pack_includes_and_real_savings(client, admin_headers):
    d = _detail(client, admin_headers, "pack-creador-completo")
    assert len(d["includes"]) == 6
    assert all(i["kind"] == "ebook" for i in d["includes"])
    # Ahorro real: 6 × 19.99 = 119.94; 119.94 − 59.99 = 59.95.
    assert d["separate_total_usd"] == "119.94"
    assert d["savings_usd"] == "59.95"
    assert len(d["downloads"]) == 6


def test_detail_academia_includes_six_manuals(client, admin_headers):
    d = _detail(client, admin_headers, "academia-habilidades-negocio")
    assert len(d["includes"]) == 6
    assert d["separate_total_usd"] is None
    assert d["savings_usd"] is None


def test_detail_ebook_no_includes_related_same_kind_first(client, admin_headers):
    d = _detail(client, admin_headers, "manual-claude")
    assert d["includes"] == []
    assert d["savings_usd"] is None
    assert len(d["related"]) == 3
    assert all(r["kind"] == "ebook" for r in d["related"])
    assert all(r["slug"] != "manual-claude" for r in d["related"])


def test_detail_guia_related_falls_back_to_catalog(client, admin_headers):
    d = _detail(client, admin_headers, "guia-comandos-prompts-visuales")
    assert len(d["related"]) == 3
    assert all(r["slug"] != "guia-comandos-prompts-visuales" for r in d["related"])


def test_detail_404_and_viewer_can_read(client, admin_headers, viewer_headers):
    assert client.get("/api/academy/courses/999999", headers=admin_headers).status_code == 404
    d = _detail(client, viewer_headers, "pack-creador-completo")
    # F4-5: el conteo de alumnos sigue siendo solo-admin en el detalle.
    assert d["students_count"] is None
    assert d["savings_usd"] == "59.95"
