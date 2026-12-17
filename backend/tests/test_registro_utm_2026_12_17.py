"""Captación UTM al registrarse (preparación Instagram/ManyChat,
2026-12-17): los utm_* de la URL de llegada se guardan SOLO al crear
la cuenta, normalizados (strip, minúsculas, tope 120), y el admin los
ve en Control de usuarios. Registrar sin UTM sigue funcionando
(NULL), y un registro con nombre duplicado nunca pisa el origen de la
cuenta original.
"""

import re

import pytest

from app.core.rate_limit import login_limiter, register_limiter


@pytest.fixture(autouse=True)
def _reset_login_budget():
    # La suite comparte los presupuestos de login y registro por IP:
    # sin limpiarlos, este módulo (que registra varias cuentas) caería
    # en 429 según el orden de ejecución.
    login_limiter._hits.clear()
    register_limiter._hits.clear()
    yield
    login_limiter._hits.clear()
    register_limiter._hits.clear()


def _challenge(client):
    r = client.get("/api/auth/register-challenge")
    assert r.status_code == 200, r.text
    data = r.json()
    m = re.search(r"(\d+)\s*\+\s*(\d+)", data["question"])
    assert m, data["question"]
    return data["challenge_id"], int(m.group(1)) + int(m.group(2))


def _register(client, username, **extra):
    cid, answer = _challenge(client)
    payload = {
        "username": username,
        "password": "pass1234abcd",
        "challenge_id": cid,
        "answer": answer,
        "terms_accepted": True,
    }
    payload.update(extra)
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 201, r.text
    return r.json()


def _user_out(client, admin_headers, username):
    offset = 0
    while True:
        r = client.get(f"/api/users?limit=200&offset={offset}", headers=admin_headers)
        assert r.status_code == 200, r.text
        page = r.json()
        if not page:
            break
        for u in page:
            if u["username"] == username:
                return u
        offset += len(page)
    raise AssertionError(f"usuario {username} no aparece en /api/users")


def test_registro_guarda_utm_normalizado(client, admin_headers):
    _register(
        client,
        "utmig1",
        utm_source=" Instagram ",
        utm_medium="MANYCHAT",
        utm_campaign="Diplomado-Dic",
        utm_content="reel-3",
        utm_term="ia",
    )
    u = _user_out(client, admin_headers, "utmig1")
    assert u["utm_source"] == "instagram"
    assert u["utm_medium"] == "manychat"
    assert u["utm_campaign"] == "diplomado-dic"
    assert u["utm_content"] == "reel-3"
    assert u["utm_term"] == "ia"


def test_registro_sin_utm_guarda_null(client, admin_headers):
    _register(client, "utmsin1")
    u = _user_out(client, admin_headers, "utmsin1")
    assert u["utm_source"] is None
    assert u["utm_medium"] is None
    assert u["utm_campaign"] is None
    assert u["utm_content"] is None
    assert u["utm_term"] is None


def test_utm_vacio_o_largo_no_rompe_el_registro(client, admin_headers):
    # Un UTM con typo o larguísimo nunca cuesta la cuenta: vacío ->
    # None, y el valor se recorta a 120 caracteres.
    _register(
        client,
        "utmraro1",
        utm_source="   ",
        utm_campaign="x" * 300,
    )
    u = _user_out(client, admin_headers, "utmraro1")
    assert u["utm_source"] is None
    assert u["utm_campaign"] == "x" * 120


def test_registro_duplicado_no_pisa_el_origen(client, admin_headers):
    _register(client, "utmdup1", utm_source="instagram", utm_campaign="original")
    # Mismo nombre, otra campaña: el 201 genérico no crea fila ni
    # sobrescribe el origen de la cuenta existente.
    _register(client, "utmdup1", utm_source="tiktok", utm_campaign="segunda")
    u = _user_out(client, admin_headers, "utmdup1")
    assert u["utm_source"] == "instagram"
    assert u["utm_campaign"] == "original"


def test_utm_solo_visible_para_admin(client, viewer_headers):
    # /api/users sigue siendo solo-admin: el UTM no se filtra a
    # cuentas prueba.
    r = client.get("/api/users", headers=viewer_headers)
    assert r.status_code == 403, r.text
