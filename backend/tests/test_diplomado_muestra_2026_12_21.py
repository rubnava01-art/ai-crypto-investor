"""Muestra del Módulo 1 del Diplomado (2026-12-21): código especial
validado en servidor, alcance solo Módulo 1 (sin certificado ni
módulos 2–6) y rate-limit anti fuerza bruta."""

import pytest

from app.api.diplomado_muestra import (
    CODIGO_DEFECTO,
    CODIGO_ENV,
    LECCIONES_MUESTRA,
    codigo_valido,
    codigo_vigente,
    muestra_limiter,
)

URL = "/api/diplomado/muestra/desbloquear"


@pytest.fixture(autouse=True)
def _limpio(monkeypatch):
    muestra_limiter.clear()
    monkeypatch.delenv(CODIGO_ENV, raising=False)
    yield
    muestra_limiter.clear()


def test_codigo_por_defecto_documentado():
    assert CODIGO_DEFECTO == "MUESTRA2026"
    assert codigo_vigente() == "MUESTRA2026"
    assert codigo_valido("MUESTRA2026")
    assert codigo_valido("  muestra2026 ")  # sin importar mayúsculas
    assert not codigo_valido("OTRO2026")
    assert not codigo_valido("")


def test_codigo_configurable_por_entorno(monkeypatch):
    monkeypatch.setenv(CODIGO_ENV, "GROW-PRUEBA")
    assert codigo_vigente() == "GROW-PRUEBA"
    assert codigo_valido("grow-prueba")
    assert not codigo_valido("MUESTRA2026")


def test_desbloqueo_valido_solo_modulo_1(client):
    r = client.post(URL, json={"codigo": "MUESTRA2026"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["desbloqueado"] is True
    assert data["modulo"]["id"] == "fundamentos"
    assert data["modulo"]["numero"] == 1
    assert data["modulo"]["total_modulos"] == 6
    assert data["modulo"]["lecciones"] == LECCIONES_MUESTRA
    # Sin acceso a módulos 2–6 ni certificado.
    assert data["certificado"] is False
    assert data["modulos_restantes"] == 5
    for leccion in data["modulo"]["lecciones"]:
        assert leccion.startswith("f")
    assert "ml1-tipos" not in data["modulo"]["lecciones"]
    assert "et4-proyecto" not in data["modulo"]["lecciones"]


def test_codigo_invalido_403(client):
    r = client.post(URL, json={"codigo": "NO-ES-ESTE"})
    assert r.status_code == 403
    r = client.post(URL, json={"codigo": ""})
    assert r.status_code == 403


def test_rate_limit_tras_5_fallos(client):
    for _ in range(5):
        r = client.post(URL, json={"codigo": "MALO"})
        assert r.status_code == 403
    # El sexto intento se bloquea aunque el código sea el bueno.
    r = client.post(URL, json={"codigo": "MUESTRA2026"})
    assert r.status_code == 429
    assert r.headers.get("Retry-After") == "600"


def test_codigo_valido_no_consume_presupuesto(client):
    for _ in range(8):
        r = client.post(URL, json={"codigo": "MUESTRA2026"})
        assert r.status_code == 200


def test_alias_muestras2026_entrevista(client):
    # Alias publicado en richardtaty.com (con S): mismo alcance.
    assert codigo_valido("MUESTRAS2026")
    assert codigo_valido(" muestras2026 ")
    r = client.post(URL, json={"codigo": "MUESTRAS2026"})
    assert r.status_code == 200, r.text
    assert r.json()["certificado"] is False
    assert r.json()["modulos_restantes"] == 5
    # Abuso: variantes cercanas siguen 403.
    for malo in ("MUESTRASS2026", "MUESTRA2027", "MUESTRAS202"):
        assert client.post(URL, json={"codigo": malo}).status_code == 403
