"""Activación de cuentas: inmediata desde 2026-12-16 (decisión del
dueño, hero de negocio pequeño). El registro público activa la cuenta
al instante con su prueba de 14 días; ya no nace pendiente. Las
cuentas pendientes HEREDADAS (fila PendingActivation de antes del
cambio) siguen bloqueadas hasta que un admin las apruebe o rechace:
esos caminos se prueban recreando la fila directamente. Las cuentas
creadas por un admin nacen activas.
"""

import re

import pytest

from app.core.rate_limit import login_limiter
from app.core.security import create_access_token


@pytest.fixture(autouse=True)
def _reset_login_budget():
    """La suite comparte un solo presupuesto de login (10/min por IP) y
    este módulo corre tarde en orden alfabético: sin esto, sus llamadas
    a /api/auth/login caerían en 429 por llamadas de otros módulos. Limpiar
    el limitador en memoria antes de cada prueba lo hace independiente
    del orden (solo afecta a los tests, nunca al código)."""
    login_limiter._hits.clear()
    yield
    login_limiter._hits.clear()


def _challenge(client):
    r = client.get("/api/auth/register-challenge")
    assert r.status_code == 200, r.text
    data = r.json()
    m = re.search(r"(\d+)\s*\+\s*(\d+)", data["question"])
    assert m, data["question"]
    return data["challenge_id"], int(m.group(1)) + int(m.group(2))


def _register(client, username):
    cid, answer = _challenge(client)
    r = client.post(
        "/api/auth/register",
        json={"username": username, "password": "pass1234abcd", "challenge_id": cid, "answer": answer, "terms_accepted": True},
    )
    assert r.status_code == 201, r.text
    return r.json()


def _token(username):
    return {"Authorization": f"Bearer {create_access_token(username)}"}


def _make_legacy_pending(app, username):
    """Recrea el estado pendiente heredado: fila PendingActivation
    directa y sin suscripción, como las cuentas de antes de la
    activación inmediata."""
    from app.database import get_db
    from app.models.tables import PendingActivation, Suscripcion, User

    gen = app.dependency_overrides[get_db]()
    db = next(gen)
    try:
        uid = db.query(User).filter(User.username == username).first().id
        db.query(Suscripcion).filter(Suscripcion.user_id == uid).delete()
        db.add(PendingActivation(user_id=uid))
        db.commit()
        return uid
    finally:
        gen.close()


def _list_users(client, headers):
    # Fase 8: la suite comparte una BD y ya supera los 100 usuarios
    # del límite por defecto — un usuario creado tarde quedaba fuera
    # de la primera página (KeyError). Se pagina hasta agotar.
    users = {}
    offset = 0
    while True:
        r = client.get(f"/api/users?limit=200&offset={offset}", headers=headers)
        assert r.status_code == 200, r.text
        page = r.json()
        if not page:
            break
        users.update({u["username"]: u for u in page})
        offset += len(page)
    return users


def test_register_activates_immediately_and_login_works(client, admin_headers):
    body = _register(client, "pend1")
    assert body["role"] == "prueba"
    assert body["status"] == "active"

    # Entra de inmediato con su prueba de 14 días, sin aprobación.
    r = client.post("/api/auth/login", json={"username": "pend1", "password": "pass1234abcd"})
    assert r.status_code == 200, r.text
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    sub = client.get("/api/suscripciones/mia", headers=headers).json()["suscripcion"]
    assert sub["estado"] == "prueba_activa"
    assert 13 <= sub["dias_restantes_prueba"] <= 14

    users = _list_users(client, admin_headers)
    assert users["pend1"]["status"] == "active"


def test_legacy_pending_login_blocked(client, app, admin_headers):
    _register(client, "pendlegacy")
    _make_legacy_pending(app, "pendlegacy")

    # Contraseña correcta pero pendiente heredada: 403, sin token.
    r = client.post("/api/auth/login", json={"username": "pendlegacy", "password": "pass1234abcd"})
    assert r.status_code == 403, r.text
    assert "pendiente" in r.json()["detail"]

    users = _list_users(client, admin_headers)
    assert users["pendlegacy"]["status"] == "pending"


def test_approve_enables_login(client, app, admin_headers):
    _register(client, "pend2")
    _make_legacy_pending(app, "pend2")
    # S-1 (corrida 2026-11-24): el registro ya no devuelve el id (null
    # en nuevo y duplicado); el admin lo resuelve por el listado, como
    # en el panel de Control de usuarios.
    user_id = _list_users(client, admin_headers)["pend2"]["id"]
    r = client.post(f"/api/users/{user_id}/approve", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "active"

    r = client.post("/api/auth/login", json={"username": "pend2", "password": "pass1234abcd"})
    assert r.status_code == 200, r.text
    assert len(r.json()["access_token"]) > 20


def test_reject_deletes_account(client, app, admin_headers):
    _register(client, "pend3")
    _make_legacy_pending(app, "pend3")
    # S-1: id por el listado (ver test_approve_enables_login).
    user_id = _list_users(client, admin_headers)["pend3"]["id"]
    r = client.post(f"/api/users/{user_id}/reject", headers=admin_headers)
    assert r.status_code == 204, r.text

    users = _list_users(client, admin_headers)
    assert "pend3" not in users
    r = client.post("/api/auth/login", json={"username": "pend3", "password": "pass1234abcd"})
    assert r.status_code == 401


def test_non_admin_cannot_approve_or_reject(client, app, admin_headers):
    _register(client, "pend4")
    _make_legacy_pending(app, "pend4")
    # S-1: id por el listado (ver test_approve_enables_login).
    body = _list_users(client, admin_headers)["pend4"]
    # Prueba activa creada por el admin para intentar aprobar/rechazar.
    r = client.post(
        "/api/users",
        json={"username": "probador", "password": "pass1234abcd", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    prueba = _token("probador")
    r = client.post(f"/api/users/{body['id']}/approve", headers=prueba)
    assert r.status_code == 403, r.text
    r = client.post(f"/api/users/{body['id']}/reject", headers=prueba)
    assert r.status_code == 403, r.text
    # Sigue pendiente.
    assert _list_users(client, admin_headers)["pend4"]["status"] == "pending"


def test_approve_non_pending_is_409_and_admin_created_is_active(client, admin_headers):
    users = _list_users(client, admin_headers)
    admin_id = users["admin"]["id"]
    assert users["admin"]["status"] == "active"
    r = client.post(f"/api/users/{admin_id}/approve", headers=admin_headers)
    assert r.status_code == 409, r.text

    r = client.post(
        "/api/users",
        json={"username": "creadoadmin", "password": "pass1234abcd", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    assert r.json()["status"] == "active"
