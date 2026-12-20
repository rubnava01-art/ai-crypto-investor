"""RBAC tests: admin has full control; 'prueba' users can view + run tests only."""
def _login(client, username, password):
    r = client.post("/api/auth/login", json={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def _admin(client):
    return _login(client, "admin", "secret")


def _make_viewer(client):
    h = _admin(client)
    r = client.post("/api/users", json={"username": "viewer1", "password": "viewerpass12", "role": "prueba"}, headers=h)
    assert r.status_code in (201, 409), r.text
    return _login(client, "viewer1", "viewerpass12")


def test_me_reports_role(client):
    # Acceso 2026-10-26: the seeded owner admin holds the super admin tier.
    r = client.get("/api/auth/me", headers=_admin(client))
    assert r.status_code == 200
    assert r.json()["role"] == "super_admin"
    assert r.json()["is_admin"] is True
    assert r.json()["is_super_admin"] is True


def test_admin_user_crud(client):
    h = _admin(client)
    r = client.post("/api/users", json={"username": "nuevo", "password": "pass1234abcd", "role": "prueba"}, headers=h)
    assert r.status_code == 201, r.text
    uid = r.json()["id"]
    assert r.json()["role"] == "prueba"

    r = client.get("/api/users?limit=200", headers=h)
    assert r.status_code == 200
    names = [u["username"] for u in r.json()]
    # limit=200 (máximo): la suite comparte una única BD y el total de
    # usuarios ya supera el límite por defecto (100), así que el usuario
    # recién creado quedaba fuera de la primera página.
    assert "nuevo" in names and "admin" in names

    r = client.patch(f"/api/users/{uid}", json={"role": "admin"}, headers=h)
    assert r.status_code == 200 and r.json()["is_admin"] is True

    r = client.delete(f"/api/users/{uid}", headers=h)
    assert r.status_code == 204

    r = client.post("/api/users", json={"username": "admin", "password": "xxxx12345678", "role": "prueba"}, headers=h)
    assert r.status_code == 409


def test_admin_list_includes_profile_email_and_name(client, admin_headers):
    # Acceso 2026-12-20: el login acepta el correo como identificador,
    # así que la lista del admin incluye el correo y el nombre visible
    # del perfil para localizar la cuenta sin abrir su perfil.
    # Sin logins propios (presupuesto de 10/min de la suite, ver
    # conftest): cabeceras compartidas y el perfil se siembra en la BD.
    from app.models.tables import User
    from tests.conftest import TestingSession

    r = client.post("/api/users", json={"username": "concorreo", "password": "pass1234abcd", "role": "prueba"}, headers=admin_headers)
    assert r.status_code == 201, r.text
    assert r.json()["email"] is None and r.json()["display_name"] is None

    db = TestingSession()
    try:
        u = db.query(User).filter(User.username == "concorreo").first()
        u.email = "ana@example.com"
        u.display_name = "Ana Prueba"
        db.commit()
    finally:
        db.close()

    # limit=200 (máximo): la suite comparte una única BD y el total de
    # usuarios ya supera el límite por defecto (100), igual que en
    # test_admin_user_crud.
    users = client.get("/api/users?limit=200", headers=admin_headers).json()
    row = [u for u in users if u["username"] == "concorreo"][0]
    assert row["email"] == "ana@example.com"
    assert row["display_name"] == "Ana Prueba"


def test_admin_cannot_delete_self_or_demote_self(client):
    h = _admin(client)
    users = client.get("/api/users", headers=h).json()
    admin_id = [u for u in users if u["username"] == "admin"][0]["id"]
    assert client.delete(f"/api/users/{admin_id}", headers=h).status_code == 400
    assert client.patch(f"/api/users/{admin_id}", json={"role": "prueba"}, headers=h).status_code == 400


def test_viewer_blocked_from_controls(client):
    h = _make_viewer(client)
    assert client.get("/api/users", headers=h).status_code == 403
    assert client.post("/api/users", json={"username": "x1", "password": "pass1234abcd"}, headers=h).status_code == 403
    assert client.post("/api/scanner/start", headers=h).status_code == 403
    assert client.post("/api/scanner/stop", headers=h).status_code == 403
    assert client.post("/api/simulation/mode", json={"mode": "paper"}, headers=h).status_code == 403
    assert client.post("/api/risk/kill-switch", headers=h).status_code == 403


def test_viewer_can_view_and_test(client):
    h = _make_viewer(client)
    assert client.get("/api/system/status", headers=h).status_code == 200
    # Invertir fuera de la demo desde 2026-11-23: precios y backtest
    # son 403 para prueba (antes 200/503 y "test" permitido).
    assert client.get("/api/market/prices", headers=h).status_code == 403
    me = client.get("/api/auth/me", headers=h)
    assert me.json()["role"] == "prueba"
    r = client.post("/api/backtest/run", json={}, headers=h)
    assert r.status_code == 403
