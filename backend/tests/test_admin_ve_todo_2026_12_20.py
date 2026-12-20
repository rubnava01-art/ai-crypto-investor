"""Admin ve todo (2026-12-20, orden de Rubén): el administrador accede
a todas las herramientas, todos los cursos y todos los perfiles, con
las cuentas de prueba marcadas. Cada bypass se prueba en positivo
(admin sí) y en negativo (normal/invitado no gana nada nuevo).
"""

from app.core.perfiles import MODULOS_CLIENTE, MODULOS_PRUEBA, MODULOS_TODOS
from app.core.security import create_guest_token


def _guest_headers() -> dict:
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def _diplomado(client, headers):
    r = client.get("/api/academy/courses?kind=diplomado", headers=headers)
    assert r.status_code == 200, r.text
    rows = r.json()
    assert len(rows) == 1
    return rows[0]


# -- Herramientas en el perfil -------------------------------------------

def test_herramientas_en_modulos_admin_y_prueba_no_cliente():
    assert "herramientas" in MODULOS_TODOS
    assert "herramientas" in MODULOS_PRUEBA
    assert "herramientas" not in MODULOS_CLIENTE


def test_perfil_admin_incluye_herramientas(client, admin_headers):
    r = client.get("/api/acceso/perfil", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert "herramientas" in r.json()["modulos"]


def test_perfil_prueba_incluye_herramientas(client, viewer_headers):
    r = client.get("/api/acceso/perfil", headers=viewer_headers)
    assert r.status_code == 200, r.text
    assert "herramientas" in r.json()["modulos"]


# -- Cursos: acceso admin total ------------------------------------------

def test_admin_acceso_total_diplomado_sin_compra(client, admin_headers):
    curso = _diplomado(client, admin_headers)
    assert curso["has_access"] is True
    assert curso["access_via"] == "admin"


def test_prueba_acceso_registrado_no_admin(client, viewer_headers):
    curso = _diplomado(client, viewer_headers)
    assert curso["has_access"] is True
    assert curso["access_via"] == "registered"


def test_invitado_sin_acceso_al_contenido(client):
    curso = _diplomado(client, _guest_headers())
    assert curso["has_access"] is False
    assert curso["access_via"] == "guest"
    assert curso["downloads"] == []


def test_detalle_admin_acceso_total(client, admin_headers):
    curso = _diplomado(client, admin_headers)
    r = client.get(f"/api/academy/courses/{curso['id']}", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.json()["has_access"] is True
    assert r.json()["access_via"] == "admin"


def test_admin_descarga_pdf_pago_sin_compra(client, admin_headers):
    r = client.get("/api/academy/courses", headers=admin_headers)
    ebook = next(c for c in r.json() if c["slug"] == "manual-claude")
    r = client.get(f"/api/academy/courses/{ebook['id']}/download", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.headers["content-type"].startswith("application/pdf")


def test_invitado_no_descarga_pdf(client):
    r = client.get("/api/academy/courses", headers=_guest_headers())
    assert r.status_code == 200, r.text
    ebook = next(c for c in r.json() if c["slug"] == "manual-claude")
    r = client.get(f"/api/academy/courses/{ebook['id']}/download", headers=_guest_headers())
    # El invitado con token recibe 403 (sin sesión registrada no hay PDF).
    assert r.status_code == 403


# -- Perfiles y pruebas ---------------------------------------------------

def test_detalle_usuario_admin_ve_todo(client, admin_headers, viewer_headers):
    users = client.get("/api/users", headers=admin_headers).json()
    viewer = next(u for u in users if u["username"] == "suiteviewer")
    r = client.get(f"/api/users/{viewer['id']}", headers=admin_headers)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["username"] == "suiteviewer"
    assert "herramientas" in body["modulos"]
    assert "estudiar" in body["modulos"]
    assert body["es_cuenta_prueba"] is False
    # Nunca viajan credenciales.
    assert "password" not in body
    assert "password_hash" not in body


def test_detalle_usuario_solo_admin(client, admin_headers, viewer_headers):
    users = client.get("/api/users", headers=admin_headers).json()
    viewer = next(u for u in users if u["username"] == "suiteviewer")
    r = client.get(f"/api/users/{viewer['id']}", headers=viewer_headers)
    assert r.status_code == 403


def test_cuenta_prueba_marcada(client, admin_headers):
    r = client.post(
        "/api/users",
        json={"username": "prueba", "password": "pruebapass12", "role": "prueba"},
        headers=admin_headers,
    )
    assert r.status_code in (201, 409), r.text
    users = client.get("/api/users?limit=200", headers=admin_headers).json()
    demo = next(u for u in users if u["username"] == "prueba")
    assert demo["es_cuenta_prueba"] is True
    admin = next(u for u in users if u["username"] == "admin")
    assert admin["es_cuenta_prueba"] is False
