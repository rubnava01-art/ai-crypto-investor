"""Nukitch 2026-12-18: unicidad de username sin distinguir mayúsculas.

Hallazgo de la auditoría diaria: el login (2026-12-17) resuelve el
identificador con func.lower(), pero el registro público detectaba el
duplicado con match exacto. «Admin» y «admin» eran dos cuentas para el
registro y la misma para el login; con la activación inmediata la
variante nacía activa, sus fallos de clave bloqueaban la cuenta
canónica real (lockout compartido) y el .first() del login resolvía
entre filas con orden no garantizado.

Arreglo: el registro, la creación por admin y el renombrado detectan
el duplicado sin distinguir mayúsculas, y el login resuelve primero
el username exacto (determinista si ya existieran variantes).
"""

import re

import pytest

from app.core.rate_limit import login_limiter, login_lockout, register_limiter
from app.core.security import hash_password
from app.models.tables import User
from tests.conftest import TestingSession


@pytest.fixture(autouse=True)
def _limites_limpios():
    login_limiter.clear()
    register_limiter._hits.clear()
    login_lockout.clear()
    yield
    login_limiter.clear()
    register_limiter._hits.clear()
    login_lockout.clear()


def _challenge(client):
    r = client.get("/api/auth/register-challenge")
    assert r.status_code == 200, r.text
    data = r.json()
    m = re.search(r"(\d+)\s*\+\s*(\d+)", data["question"])
    assert m, data["question"]
    return data["challenge_id"], int(m.group(1)) + int(m.group(2))


def _register(client, username, password="pass1234abcd"):
    cid, answer = _challenge(client)
    r = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "password": password,
            "challenge_id": cid,
            "answer": answer,
            "terms_accepted": True,
        },
    )
    assert r.status_code == 201, r.text
    return r.json()


def _rows_lower(username: str) -> list[User]:
    db = TestingSession()
    try:
        from sqlalchemy import func

        return (
            db.query(User)
            .filter(func.lower(User.username) == username.lower())
            .all()
        )
    finally:
        db.close()


def _login(client, username, password):
    return client.post(
        "/api/auth/login", json={"username": username, "password": password}
    )


def _me_username(client, token: str) -> str:
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200, r.text
    return r.json()["username"]


def test_registro_variante_mayusculas_no_crea_segunda_cuenta(client):
    _register(client, "nukitchcase1", password="clave-original-1")
    # La variante con otra clave recibe el 201 genérico (sin oráculo
    # de enumeración) pero NO crea fila ni prueba nueva.
    body = _register(client, "NukitchCase1", password="clave-variante-2")
    assert body["id"] is None
    rows = _rows_lower("nukitchcase1")
    assert len(rows) == 1
    assert rows[0].username == "nukitchcase1"
    # La clave de la variante no entra (resuelve la cuenta original).
    r = _login(client, "NukitchCase1", "clave-variante-2")
    assert r.status_code == 401, r.text
    # La clave original entra escribiendo el nombre como sea.
    r = _login(client, "NUKITCHCASE1", "clave-original-1")
    assert r.status_code == 200, r.text
    assert _me_username(client, r.json()["access_token"]) == "nukitchcase1"


def test_login_resuelve_exacto_si_ya_existian_variantes(client):
    # Variantes preexistentes (sembradas directo, como las que el
    # registro exacto pudo crear antes del arreglo): cada una entra
    # con SU clave escribiendo su nombre exacto, y la clave de la
    # otra no sirve para ella.
    db = TestingSession()
    try:
        db.add(
            User(
                username="VarianteNukA",
                password_hash=hash_password("clave-a-segura-1"),
                is_admin=False,
            )
        )
        db.add(
            User(
                username="variantenuka",
                password_hash=hash_password("clave-b-segura-2"),
                is_admin=False,
            )
        )
        db.commit()
    finally:
        db.close()

    r = _login(client, "VarianteNukA", "clave-a-segura-1")
    assert r.status_code == 200, r.text
    assert _me_username(client, r.json()["access_token"]) == "VarianteNukA"

    r = _login(client, "variantenuka", "clave-b-segura-2")
    assert r.status_code == 200, r.text
    assert _me_username(client, r.json()["access_token"]) == "variantenuka"

    # Claves cruzadas: 401 determinista (antes dependía del orden
    # del .first() sin distinguir mayúsculas).
    assert _login(client, "VarianteNukA", "clave-b-segura-2").status_code == 401
    assert _login(client, "variantenuka", "clave-a-segura-1").status_code == 401


def test_admin_no_crea_variante_mayusculas(client, admin_headers):
    r = client.post(
        "/api/users",
        json={"username": "nukitchadmin1", "password": "clave-admin-123", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    r = client.post(
        "/api/users",
        json={"username": "NukitchAdmin1", "password": "clave-admin-456", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 409, r.text


def test_admin_renombrar_a_variante_de_otro_es_409_y_propio_es_ok(
    client, admin_headers
):
    r = client.post(
        "/api/users",
        json={"username": "nukitchren1", "password": "clave-ren-12345", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    uid1 = r.json()["id"]
    r = client.post(
        "/api/users",
        json={"username": "nukitchren2", "password": "clave-ren-12345", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    uid2 = r.json()["id"]

    # Renombrar el 2 a la variante en mayúsculas del 1: choque.
    r = client.patch(
        f"/api/users/{uid2}",
        json={"username": "NukitchRen1"},
        headers=admin_headers,
    )
    assert r.status_code == 409, r.text

    # Cambiar solo las mayúsculas del propio nombre: permitido.
    r = client.patch(
        f"/api/users/{uid1}",
        json={"username": "NukitchRen1"},
        headers=admin_headers,
    )
    assert r.status_code == 200, r.text
    assert r.json()["username"] == "NukitchRen1"
