import uuid
"""Login flexible + recuperación del dueño (2026-12-17).

Causa raíz diagnosticada: el login exigía el username exacto y
sensible a mayúsculas (sin aceptar el correo), y la cuenta admin no
tenía ninguna vía de recuperación si la clave se perdía (el sembrado
nunca sobrescribe la fila y solo un admin puede resetear claves).
Estos tests fijan el arreglo: identificador usuario-o-correo sin
distinguir mayúsculas, bloqueo llaveado por la cuenta canónica y
reseteo del admin por entorno una vez por nonce.
"""
from app.config import settings
import pytest

from app.core.rate_limit import login_limiter, login_lockout
from app.core.security import hash_password
from app.main import seed_demo_data
from app.models.tables import User
from tests.conftest import TestingSession


@pytest.fixture(autouse=True)
def _limites_limpios():
    # La suite comparte proceso: sin esto, el límite por IP (10/min)
    # de tests anteriores devuelve 429 y tapa el comportamiento
    # bajo prueba.
    login_limiter.clear()
    login_lockout.clear()
    yield
    login_limiter.clear()
    login_lockout.clear()


def _make_user(username: str, password: str, email: str | None = None) -> None:
    db = TestingSession()
    try:
        if db.query(User).filter(User.username == username).first() is None:
            db.add(
                User(
                    username=username,
                    password_hash=hash_password(password),
                    is_admin=False,
                    email=email,
                    email_verified=bool(email),
                )
            )
            db.commit()
    finally:
        db.close()


def test_login_acepta_mayusculas_y_correo(client):
    _make_user("duenoprueba", "clave-segura-123", email="dueno@example.com")
    # Mayúsculas (autocapitalización del móvil) ya no dejan fuera.
    r = client.post(
        "/api/auth/login",
        json={"username": "DuenoPrueba", "password": "clave-segura-123"},
    )
    assert r.status_code == 200, r.text
    # El correo también sirve como identificador.
    r = client.post(
        "/api/auth/login",
        json={"username": "DUENO@example.com", "password": "clave-segura-123"},
    )
    assert r.status_code == 200, r.text
    # Clave incorrecta sigue siendo 401 (sin oráculo nuevo).
    r = client.post(
        "/api/auth/login",
        json={"username": "duenoprueba", "password": "clave-equivocada"},
    )
    assert r.status_code == 401, r.text


def test_lockout_se_llavea_por_cuenta_canonica(client):
    _make_user("bloqueoprueba", "clave-segura-123")
    login_lockout.clear()
    # Fallos registrados bajo la cuenta canónica bloquean también
    # cuando el intento escribe el usuario con mayúsculas (antes cada
    # forma tenía su propio contador y el bloqueo se esquivaba).
    db = TestingSession()
    try:
        for _ in range(10):
            login_lockout.record_failure("bloqueoprueba", db)
    finally:
        db.close()
    r = client.post(
        "/api/auth/login",
        json={"username": "BloqueoPrueba", "password": "clave-segura-123"},
    )
    assert r.status_code == 429, r.text
    # clear_user (la vía del reseteo del dueño) desbloquea al instante.
    db = TestingSession()
    try:
        login_lockout.clear_user("bloqueoprueba", db)
    finally:
        db.close()
    r = client.post(
        "/api/auth/login",
        json={"username": "BloqueoPrueba", "password": "clave-segura-123"},
    )
    assert r.status_code == 200, r.text
    login_lockout.clear()


def test_reseteo_admin_por_entorno_una_vez_por_nonce(client, monkeypatch):
    # Estado original del admin de la suite: el reseteo revoca tokens
    # (sube token_version) y los fixtures de sesión ya mintieron el
    # suyo; al final se restaura hash Y versión para no dejar fuera
    # a los tests siguientes.
    db = TestingSession()
    try:
        admin0 = db.query(User).filter(User.username == "admin").one()
        hash_original = admin0.password_hash
        version_original = admin0.token_version
    finally:
        db.close()
    # Clave nueva por entorno: el arranque la aplica una sola vez.
    monkeypatch.setattr(settings, "admin_reset_password", "clave-nueva-dueno-2026")
    run = uuid.uuid4().hex[:8]
    monkeypatch.setattr(settings, "admin_reset_nonce", f"nonce-prueba-1-{run}")
    seed_demo_data()
    r = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "clave-nueva-dueno-2026"},
    )
    assert r.status_code == 200, r.text
    # Mismo nonce otra vez: no vuelve a tocar la clave (la clave
    # cambiada después sobrevive a un reinicio).
    db = TestingSession()
    try:
        admin = db.query(User).filter(User.username == "admin").one()
        admin.password_hash = hash_password("clave-posterior-2026")
        db.commit()
    finally:
        db.close()
    seed_demo_data()
    r = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "clave-posterior-2026"},
    )
    assert r.status_code == 200, r.text
    # Nonce nuevo: el reseteo se puede repetir cuando el dueño lo pide.
    monkeypatch.setattr(settings, "admin_reset_password", "clave-final-dueno-2026")
    monkeypatch.setattr(settings, "admin_reset_nonce", f"nonce-prueba-2-{run}")
    seed_demo_data()
    r = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "clave-final-dueno-2026"},
    )
    assert r.status_code == 200, r.text
    # Deja la suite como estaba: restaura el hash y la versión de
    # token originales para que el token de sesión de los fixtures
    # vuelva a ser válido en los tests siguientes.
    db = TestingSession()
    try:
        admin = db.query(User).filter(User.username == "admin").one()
        admin.password_hash = hash_original
        admin.token_version = version_original
        db.commit()
    finally:
        db.close()
