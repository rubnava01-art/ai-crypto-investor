"""Medición de tokens del chat (chat-fix 2026-11-26, E).

Método documentado: tokens ≈ caracteres / 4 (aproximación estándar
para español/inglés mezclado; ~4 caracteres por token). Se mide lo
que realmente viaja y vuelve en cada flujo típico: caracteres del
payload JSON enviado (mensaje + historial) + caracteres de la
respuesta del backend (texto + sugerencias), con el backend en local
y mocks deterministas (RSS y caché de mercado). Sin red externa.

No es una aserción de contrato: solo imprime la tabla (este archivo
corre igual sobre el código ANTES (asistente-20261126) y DESPUÉS
(chat-fix) para comparar). Para el ANTES, el historial del flujo de
seguimiento usa el tope del código bajo prueba (6); para el DESPUÉS,
12 turnos recortados a 400 caracteres.
"""
import json
import time
import uuid

import pytest

import app.api.asistente as asistente_api
import app.api.market as market_api
from app.api.asistente import asistente_limiter
# Tope del código bajo prueba: 12 en el nuevo, 6 en el viejo (ahí
# era un literal en ChatIn, sin constante).
HISTORIAL_MAX_TURNOS = getattr(asistente_api, "HISTORIAL_MAX_TURNOS", 6)
from app.database import get_db
from app.models.tables import Appointment

BASE = "/api/asistente"
_RSS = {
    "nombre": "Google News (RSS)",
    "url": "https://news.google.com/rss/search?q=bitcoin",
    "texto": ("Últimas noticias (Google News):\n"
              "- Bitcoin supera un máximo (2026-11-26)\n"
              "- Ethereum acompaña la subida (2026-11-26)"),
    "publicado_en": "2026-11-26T10:00:00+00:00",
}


def _tok(chars: int) -> float:
    return round(chars / 4, 1)


def _chat(client, headers, mensaje: str, historial=None):
    asistente_limiter.clear()
    payload = {"mensaje": mensaje}
    if historial is not None:
        # Regla del frontend bajo prueba: el código NUEVO recorta
        # cada turno a 400 caracteres en buildHistorial; el viejo
        # mandaba el texto entero (tope Pydantic 1000 por turno).
        if HISTORIAL_MAX_TURNOS >= 12:
            historial = [{"rol": t["rol"], "texto": t["texto"][:400]}
                         for t in historial]
        payload["historial"] = historial
    r = client.post(f"{BASE}/chat", json=payload, headers=headers)
    req_chars = len(json.dumps(payload, ensure_ascii=False))
    body = r.json() if r.status_code == 200 else {}
    resp_chars = len(body.get("respuesta", ""))
    sug_chars = len(json.dumps(body.get("sugerencias") or [],
                               ensure_ascii=False))
    return r, req_chars, resp_chars, sug_chars


@pytest.fixture(autouse=True)
def _clear_limiter():
    asistente_limiter.clear()
    yield
    asistente_limiter.clear()


def test_medicion_tokens_flujos_tipicos(client, admin_headers, app,
                                        monkeypatch, capsys):
    monkeypatch.setattr(
        "app.api.asistente.buscar_en_internet", lambda q: dict(_RSS))
    monkeypatch.setattr(market_api, "_PRICES_CACHE",
                        {"at": time.monotonic(),
                         "payload": {
                             "source": "kraken",
                             "updated_utc": "2026-11-26T12:00:00+00:00",
                             "prices": [{"symbol": "BTC", "price_usd": 88000.0},
                                        {"symbol": "ETH", "price_usd": 2900.0}]}})
    filas = []

    def medir(nombre, mensaje, historial=None):
        r, req, resp, sug = _chat(client, admin_headers, mensaje, historial)
        assert r.status_code == 200, r.text
        total = req + resp + sug
        filas.append((nombre, req, resp, sug, total))
        return r

    # 1. Planes, turno 1.
    r1 = medir("planes (turno 1)", "¿Cuánto vale el plan Esencial?")
    # 2. Seguimiento con el historial real del turno 1 (la respuesta
    # de planes es larga: ~650 caracteres; el recorte a 400 se nota).
    hist = [{"rol": "usuario", "texto": "¿Cuánto vale el plan Esencial?"},
            {"rol": "asistente", "texto": r1.json()["respuesta"]}]
    medir("seguimiento planes", "¿Y el de Crecimiento?", hist)
    # 3. Precio con caché fresca.
    medir("precio BTC", "¿Cuánto vale el bitcoin?")
    # 4. Noticias por RSS (mock).
    medir("noticias bitcoin", "¿Qué noticias hay de bitcoin hoy?")
    # 5. Crear cita + cambio de hora (el flujo con más historial).
    nombre = f"Medicion-{uuid.uuid4().hex[:6]}"
    r5 = medir("crear cita",
               f"Crea una cita para {nombre} mañana a las 10:00")
    cita_id = r5.json()["accion"]["datos"]["id"]
    hist5 = [{"rol": "usuario",
              "texto": f"Crea una cita para {nombre} mañana a las 10:00"},
             {"rol": "asistente", "texto": r5.json()["respuesta"]}]
    medir("cambiar hora cita", "Cámbiala a las 11:00", hist5)
    # 6. Hilo largo sintético: tope de turnos del código bajo prueba,
    # turnos largos (usuario 60 + asistente 700 caracteres).
    largo = []
    for i in range(HISTORIAL_MAX_TURNOS):
        largo.append({"rol": "usuario",
                      "texto": f"pregunta larga numero {i} " + "x" * 40})
        largo.append({"rol": "asistente",
                      "texto": f"respuesta larga numero {i} " + "y" * 670})
    largo = largo[-HISTORIAL_MAX_TURNOS:]
    medir(f"hilo largo ({HISTORIAL_MAX_TURNOS} turnos)",
          "¿Y el de Crecimiento?", largo)

    # Limpieza de la cita creada.
    gen = app.dependency_overrides[get_db]()
    db = next(gen)
    try:
        db.query(Appointment).filter(Appointment.id == cita_id).delete()
        db.commit()
    finally:
        try:
            next(gen)
        except StopIteration:
            pass

    print("\nMEDICION-TOKENS tope_historial=%d" % HISTORIAL_MAX_TURNOS)
    print("flujo | req_chars | resp_chars | sug_chars | total_chars | tokens~")
    for nombre, req, resp, sug, total in filas:
        print(f"{nombre} | {req} | {resp} | {sug} | {total} | {_tok(total)}")
    print("FIN-MEDICION-TOKENS")
