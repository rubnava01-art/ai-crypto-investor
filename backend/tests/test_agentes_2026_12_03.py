"""Corrida agentes 2026-12-03 — tests del Agente backend (Nukitch).

Fixtures compartidas (client/admin_headers/viewer_headers); ningún
test hace login propio salvo donde se indica. Todo lo que se crea se
limpia.
"""
import uuid

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, assert_production_admin_not_default
from app.core.security import hash_password


def _uid(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def _prod_settings() -> Settings:
    return Settings(
        environment="production",
        jwt_secret_key="x" * 40,
        admin_password_hash=hash_password(_uid("strong")),
    )


# ------------------------------------------------- N1: admin por defecto --

def test_n1_production_admin_default_hash_raises(monkeypatch):
    """Nukitch A3-4: en producción, hash almacenado de "admin" -> no arranca."""
    monkeypatch.delenv("RENDER", raising=False)
    with pytest.raises(RuntimeError, match="default password"):
        assert_production_admin_not_default(
            hash_password("admin"), s=_prod_settings()
        )


def test_n1_production_strong_hash_passes(monkeypatch):
    monkeypatch.delenv("RENDER", raising=False)
    assert_production_admin_not_default(
        hash_password(_uid("strong")), s=_prod_settings()
    )


def test_n1_dev_admin_default_hash_no_raise(monkeypatch):
    """En dev/tests el chequeo es no-op aunque el hash sea el de fábrica."""
    monkeypatch.delenv("RENDER", raising=False)
    dev = Settings(environment="development")
    assert_production_admin_not_default(hash_password("admin"), s=dev)


def test_n1_production_no_admin_row_no_raise(monkeypatch):
    """Sin fila admin no hay nada que comprobar (el seed de producción
    crea el admin desde ADMIN_PASSWORD_HASH; la segunda pasada del
    lifespan lo cubre)."""
    monkeypatch.delenv("RENDER", raising=False)
    assert_production_admin_not_default(None, s=_prod_settings())


def test_n1_production_invalid_hash_no_raise(monkeypatch):
    """Un hash con formato inválido no es el de fábrica: no se bloquea
    por eso (el login ya lo rechaza)."""
    monkeypatch.delenv("RENDER", raising=False)
    assert_production_admin_not_default("not-a-bcrypt-hash", s=_prod_settings())


def test_n1_lifespan_production_strong_stored_admin_starts(app, monkeypatch):
    """Cableado: el lifespan en modo producción arranca cuando el admin
    almacenado (hash de "secret" del fixture) no es el de fábrica.
    assert_production_secrets() exige además JWT largo + hash env."""
    from app.config import settings

    monkeypatch.delenv("RENDER", raising=False)
    monkeypatch.setattr(settings, "environment", "production")
    monkeypatch.setattr(settings, "jwt_secret_key", "y" * 40)
    monkeypatch.setattr(settings, "admin_password_hash", hash_password("env-strong"))
    with TestClient(app) as c:
        r = c.get("/api/health")
        assert r.status_code == 200, r.text


# ------------------------------------------- N2: lockout persistente (BD) --

def _isolated_session(with_tables: bool):
    """Sesión SQLite aislada (memoria) para los tests N2: no toca la
    BD compartida de la suite."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    from app.models.tables import Base

    engine = create_engine("sqlite://")
    if with_tables:
        Base.metadata.create_all(bind=engine)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)()


def test_n2_lockout_sobrevive_a_reinicio():
    """10 fallos con BD -> bloqueado; una instancia NUEVA (memoria
    vacía, como tras un cold start) con la misma BD sigue viendo el
    bloqueo; el acierto lo borra de la BD."""
    import time

    from app.core.rate_limit import LoginLockout
    from app.models.tables import LoginLockoutRow

    username = _uid("n2restart")
    db = _isolated_session(with_tables=True)
    try:
        lock = LoginLockout()
        for _ in range(LoginLockout.MAX_FAILURES):
            lock.record_failure(username, db)
        assert lock.locked(username, db) is True
        assert db.query(LoginLockoutRow).filter(
            LoginLockoutRow.username == username
        ).first() is not None
        # Simula reinicio: instancia nueva, memoria vacía.
        restarted = LoginLockout()
        assert restarted.locked(username) is False  # sin BD: memoria vacía
        assert restarted.locked(username, db) is True  # con BD: sigue bloqueado
        restarted.record_success(username, db)
        assert LoginLockout().locked(username, db) is False
        assert db.query(LoginLockoutRow).filter(
            LoginLockoutRow.username == username
        ).first() is None
    finally:
        db.close()


def test_n2_bloqueo_expirado_no_bloquea():
    import time

    from app.core.rate_limit import LoginLockout
    from app.models.tables import LoginLockoutRow

    username = _uid("n2expiry")
    db = _isolated_session(with_tables=True)
    try:
        lock = LoginLockout()
        for _ in range(LoginLockout.MAX_FAILURES):
            lock.record_failure(username, db)
        row = db.query(LoginLockoutRow).filter(
            LoginLockoutRow.username == username
        ).first()
        assert row is not None and row.locked_until is not None
        row.locked_until = time.time() - 1  # expirado
        db.commit()
        assert LoginLockout().locked(username, db) is False
    finally:
        db.close()


def test_n2_sin_tabla_cae_a_memoria_sin_romper():
    """Migración pendiente (sin tabla): los métodos con db no lanzan
    nada y el bloqueo en memoria sigue funcionando."""
    from app.core.rate_limit import LoginLockout

    username = _uid("n2notable")
    db = _isolated_session(with_tables=False)
    try:
        lock = LoginLockout()
        for _ in range(LoginLockout.MAX_FAILURES):
            lock.record_failure(username, db)  # no debe lanzar
        assert lock.locked(username, db) is True  # vía memoria
        lock.record_success(username, db)
        assert lock.locked(username, db) is False
        lock.clear(db)
    finally:
        db.close()


def test_n2_una_sola_cabeza_alembic():
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    import os

    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cfg = Config()
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    assert ScriptDirectory.from_config(cfg).get_heads() == ["u20261217a01"]


def test_n2_login_http_bloquea_y_persiste(client, admin_headers):
    """Vía HTTP: 10 contraseñas malas -> la 11ª es 429 de lockout, y
    una instancia nueva del lockout leyendo la BD compartida lo ve
    bloqueado (el estado sobreviviría a un reinicio)."""
    from tests.conftest import TestingSession

    from app.core.rate_limit import LoginLockout, login_limiter, login_lockout
    from app.models.tables import User

    username = _uid("n2http")
    db = TestingSession()
    try:
        db.add(User(username=username, password_hash=hash_password("pass1234abcd")))
        db.commit()
        try:
            login_limiter._hits.clear()
            login_lockout.clear()
            for _ in range(LoginLockout.MAX_FAILURES):
                r = client.post(
                    "/api/auth/login",
                    json={"username": username, "password": "wrongpass"},
                )
                assert r.status_code == 401, r.text
            login_limiter._hits.clear()  # aislar el lockout del límite por IP
            r = client.post(
                "/api/auth/login",
                json={"username": username, "password": "pass1234abcd"},
            )
            assert r.status_code == 429, r.text
            assert "fallidos" in r.text
            # Instancia nueva + BD compartida: bloqueado aunque la
            # memoria del proceso se vaciara.
            assert LoginLockout().locked(username, TestingSession()) is True
        finally:
            login_lockout.clear()
            login_limiter._hits.clear()
            db.query(User).filter(User.username == username).delete()
            db.commit()
    finally:
        db.close()


# --------------------------------------------- N4: rutas que parecen públicas --

def test_n4_audit_log_exige_super_admin_sin_token(client):
    """La auditoría de rutas marcó /api/admin/audit-log como pública
    porque usa Depends(require_super_admin), no los nombres habituales.
    Sin token es 401: NO es pública."""
    r = client.get("/api/admin/audit-log")
    assert r.status_code == 401, r.text


def test_n4_portal_y_mercado_publico_exigen_token(client):
    """El portal usa Depends(get_client_contact) (que resuelve con
    get_current_user) y el mercado público Depends(_public_market_guard)
    (que resuelve con get_current_principal): sin token son 401."""
    assert client.get("/api/business/marketing/portal/me").status_code == 401
    assert client.get("/api/public/market/ticker").status_code == 401


def test_n4_health_sigue_publica(client):
    """/api/health es intencionalmente pública."""
    r = client.get("/api/health")
    assert r.status_code == 200, r.text

