"""Corrida agentes 2026-12-02 — tests del Agente 2 (backend).

Fixtures compartidas (client/admin_headers/viewer_headers); ningún
test hace login propio. Todo lo que se crea se limpia.
"""
import inspect
import os
import uuid

import pytest

BASE_BI = "/api/business/marketing/bi"


def _uid(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


# ------------------------------------------------------------------ B1 --

def test_b1_health_misma_forma_y_cabeza_cacheada(client):
    r1 = client.get("/api/health")
    assert r1.status_code == 200, r1.text
    body1 = r1.json()
    # La forma de la respuesta NO cambia: mismos campos.
    assert set(body1.keys()) == {
        "status", "version", "mode", "timestamp_utc", "git_sha",
        "built_utc", "database", "alembic_head", "migraciones",
    }
    assert body1["status"] == "ok"
    assert body1["mode"] == "demo"
    assert body1["database"] in ("ok", "error")
    # Nueva cabeza tras la migración UTM (2026-12-17) sobre la N2.
    assert body1["alembic_head"] == "c20261221a01"
    assert body1["migraciones"] == "desconocido"
    r2 = client.get("/api/health")
    assert r2.json()["alembic_head"] == body1["alembic_head"]


def test_b1_cabeza_calculada_una_vez_al_arrancar():
    from app.api import system

    assert system.ALEMBIC_HEAD == "c20261221a01"


# ------------------------------------------------------------------ B3 --

def test_b3_indice_biblioteca_cache_sin_reconstruir():
    from tests.conftest import TestingSession

    from app.api.asistente import _indice_biblioteca, invalidar_cache_biblioteca

    db = TestingSession()
    try:
        invalidar_cache_biblioteca()
        entries1 = _indice_biblioteca(db)
        entries2 = _indice_biblioteca(db)
        # Segunda llamada: mismo objeto cacheado (sin 3 COUNT() ni
        # reconstrucción por mensaje; la validación es solo por TTL).
        assert entries2 is entries1
        assert any(e["id"].startswith("curso:") for e in entries1)
        invalidar_cache_biblioteca()
        entries3 = _indice_biblioteca(db)
        assert entries3 is not entries1
        assert entries3 == entries1
    finally:
        invalidar_cache_biblioteca()
        db.close()


# ------------------------------------------------------------------ B4 --

def test_b4_ccxt_timeout_5s_y_2_intentos(monkeypatch):
    from app.data import exchanges

    assert (
        inspect.signature(exchanges.fetch_ticker)
        .parameters["attempts"].default
        == 2
    )
    assert (
        inspect.signature(exchanges.fetch_ohlcv)
        .parameters["attempts"].default
        == 2
    )
    captured: dict = {}

    class FakeExchange:
        def __init__(self, cfg):
            captured.update(cfg)

    class FakeCcxt:
        kraken = FakeExchange

    monkeypatch.setattr(exchanges, "_get_ccxt", lambda: FakeCcxt)
    exchanges.make_exchange("kraken")
    assert captured["timeout"] == 5000


# ------------------------------------------------------------------ B6 --

def _run_alembic(db_file, target, downgrade=False):
    from alembic import command
    from alembic.config import Config

    from app.config import settings

    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cfg = Config()
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    old_url = settings.database_url
    settings.database_url = f"sqlite:///{db_file}"
    try:
        if downgrade:
            command.downgrade(cfg, target)
        else:
            command.upgrade(cfg, target)
    finally:
        settings.database_url = old_url


def test_b6_migracion_una_cabeza_e_indices_hoy(tmp_path):
    from alembic.config import Config
    from alembic.script import ScriptDirectory
    from sqlalchemy import create_engine
    import sqlalchemy as sa

    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cfg = Config()
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    script = ScriptDirectory.from_config(cfg)
    assert script.get_heads() == ["c20261221a01"]

    db_file = tmp_path / "b6.db"
    _run_alembic(db_file, "head")
    engine = create_engine(f"sqlite:///{db_file}")
    try:
        insp = sa.inspect(engine)
        esperados = {
            "business_tasks": {"ix_business_tasks_done_due": ("done", "due_date")},
            "invoices": {"ix_invoices_status_due": ("status", "due_date")},
            "inventory_items": {
                "ix_inventory_items_min_qty": ("min_stock", "quantity")
            },
            "crm_reminders": {
                "ix_crm_reminders_done_remind": ("done", "remind_date")
            },
        }
        for tabla, indices in esperados.items():
            reales = {
                ix["name"]: tuple(ix["column_names"])
                for ix in insp.get_indexes(tabla)
            }
            for nombre, columnas in indices.items():
                assert reales.get(nombre) == columnas, (tabla, reales)
        # users.username YA tiene índice único (migración inicial):
        # no se añade nada para users en esta migración. En SQLite la
        # restricción UNIQUE no tiene nombre y su autoíndice no lo
        # lista get_indexes, así que se verifica por columnas.
        unique_cols = [
            list(c["column_names"])
            for c in insp.get_unique_constraints("users")
        ]
        assert ["username"] in unique_cols, unique_cols
    finally:
        engine.dispose()
    # Downgrade a la cabeza anterior: los 4 índices desaparecen.
    _run_alembic(db_file, "a51b00000008", downgrade=True)
    engine = create_engine(f"sqlite:///{db_file}")
    try:
        insp = sa.inspect(engine)
        assert "ix_business_tasks_done_due" not in {
            ix["name"] for ix in insp.get_indexes("business_tasks")
        }
        assert "ix_invoices_status_due" not in {
            ix["name"] for ix in insp.get_indexes("invoices")
        }
        assert "ix_inventory_items_min_qty" not in {
            ix["name"] for ix in insp.get_indexes("inventory_items")
        }
        assert "ix_crm_reminders_done_remind" not in {
            ix["name"] for ix in insp.get_indexes("crm_reminders")
        }
    finally:
        engine.dispose()


# ------------------------------------------------------------------ B7 --

def test_b7_csv_mayor_2mb_rechazado_413(client, admin_headers):
    header = "nombre,email,telefono,origen,etapa,estado,etiquetas,notas\n"
    fila = "X" * 100 + ",,,manual,nuevo,nuevo,,\n"
    big = header + fila * 30000  # ~3,6 MB
    assert len(big.encode("utf-8")) > 2 * 1024 * 1024
    r = client.post(
        "/api/crm/contacts/import",
        content=big.encode("utf-8"),
        headers={**admin_headers, "Content-Type": "text/csv"},
    )
    assert r.status_code == 413, r.text


def test_b7_csv_pequeno_sigue_importando(client, admin_headers):
    name = _uid("B7CSV")
    csv_text = (
        "nombre,email,telefono,origen,etapa,estado,etiquetas,notas\n"
        f"{name},b7@csv.test,555,manual,nuevo,nuevo,,Fila B7.\n"
    )
    r = client.post(
        "/api/crm/contacts/import",
        content=csv_text.encode("utf-8"),
        headers={**admin_headers, "Content-Type": "text/csv"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["creados"] == 1
    rows = client.get(
        "/api/crm/contacts", params={"q": "b7@csv.test"}, headers=admin_headers
    ).json()
    assert len(rows) == 1
    r = client.delete(f"/api/crm/contacts/{rows[0]['id']}", headers=admin_headers)
    assert r.status_code in (200, 204), r.text


# ------------------------------------------------------------------ B8 --

def test_b8_enlace_verificacion_contiene_token_real():
    from app.core.email_verification import _verification_link

    token = "tok-prueba-20261202-abc"
    link = _verification_link(token)
    assert token in link
    assert "redacted" not in link


def test_b8_correo_encolado_contiene_token_real():
    from tests.conftest import TestingSession

    from app.core.email_outbox import OUTBOX, clear_outbox
    from app.core.email_verification import issue_verification_token
    from app.core.security import hash_password
    from app.models.tables import User

    db = TestingSession()
    try:
        clear_outbox()
        user = User(
            username=_uid("b8user"),
            password_hash=hash_password("clave-segura-12"),
            is_admin=False,
            email="b8@test.local",
        )
        db.add(user)
        db.flush()
        token = issue_verification_token(db, user)
        assert OUTBOX, "el correo de verificación no se encoló"
        assert token in OUTBOX[-1].body
        assert "redacted" not in OUTBOX[-1].body
    finally:
        db.rollback()
        db.close()
        clear_outbox()


# ------------------------------------------------------------------ B9 --

def test_b9_cache_control_hoy_y_referidos(client, admin_headers):
    r = client.get("/api/dashboard/hoy", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.headers.get("Cache-Control") == "private, max-age=60"

    r = client.post(
        "/api/referrals/campaigns",
        json={"name": _uid("B9Camp"), "reward_type": "fixed",
              "reward_value": "0", "status": "active"},
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    campaign_id = r.json()["id"]
    try:
        r = client.get(
            f"/api/referrals/campaigns/{campaign_id}/referrals",
            headers=admin_headers,
        )
        assert r.status_code == 200, r.text
        assert r.headers.get("Cache-Control") == "private, max-age=60"
        # La ruta completa /api/dashboard NO se cachea.
        r = client.get("/api/dashboard", headers=admin_headers)
        assert r.status_code == 200, r.text
        assert "max-age=60" not in (r.headers.get("Cache-Control") or "")
    finally:
        from tests.conftest import TestingSession

        from app.models.tables import ReferralCampaign

        db = TestingSession()
        try:
            row = db.get(ReferralCampaign, campaign_id)
            if row is not None:
                db.delete(row)
                db.commit()
        finally:
            db.close()


# ----------------------------------------------------------------- B10 --

class _FakeResp:
    def __init__(self, status, payload=None):
        self.status_code = status
        self._payload = payload or {}

    def json(self):
        return self._payload


def _openai_ok_payload():
    return {"choices": [{"message": {"content": "  Análisis listo.  "}}]}


def test_b10_reintenta_5xx_y_luego_ok(monkeypatch):
    from app.ai import models as models_mod

    calls: list = []
    responses = [_FakeResp(500), _FakeResp(200, _openai_ok_payload())]

    def fake_post(*args, **kwargs):
        calls.append(kwargs.get("timeout"))
        return responses.pop(0)

    monkeypatch.setattr(models_mod.httpx, "post", fake_post)
    m = models_mod.OpenAICompatibleModel("https://x.test", "k", "m")
    assert m.complete("sys", "hola") == "Análisis listo."
    assert len(calls) == 2
    assert calls[0] == 15.0


def test_b10_no_reintenta_4xx(monkeypatch):
    import httpx as _httpx  # noqa: F401  (solo para el tipo de error)
    from app.ai import models as models_mod
    from app.ai.models import AIModelError

    calls: list = []

    def fake_post(*args, **kwargs):
        calls.append(1)
        return _FakeResp(401)

    monkeypatch.setattr(models_mod.httpx, "post", fake_post)
    m = models_mod.OpenAICompatibleModel("https://x.test", "k", "m")
    with pytest.raises(AIModelError):
        m.complete("sys", "hola")
    assert len(calls) == 1


def test_b10_reintenta_error_de_red_y_agota(monkeypatch):
    import httpx

    from app.ai import models as models_mod
    from app.ai.models import AIModelError

    calls: list = []

    def fake_post(*args, **kwargs):
        calls.append(1)
        if len(calls) == 1:
            raise httpx.TimeoutException("slow")
        return _FakeResp(200, _openai_ok_payload())

    monkeypatch.setattr(models_mod.httpx, "post", fake_post)
    m = models_mod.OpenAICompatibleModel("https://x.test", "k", "m")
    assert m.complete("sys", "hola") == "Análisis listo."
    assert len(calls) == 2

    def fake_post_siempre_falla(*args, **kwargs):
        calls.append(1)
        raise httpx.ConnectError("down", request=None)

    monkeypatch.setattr(models_mod.httpx, "post", fake_post_siempre_falla)
    n_before = len(calls)
    with pytest.raises(AIModelError):
        m.complete("sys", "hola")
    assert len(calls) - n_before == 2  # intento + UN reintento
