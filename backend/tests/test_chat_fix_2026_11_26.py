"""Corrida 2026-11-26, chat-fix — arregla el chat en local (sin publicar).

Cubre las 5 causas del diagnóstico en vivo del 26 nov 2026 ~19:12 PT:
1. timeout 20 s vs cold start ~53 s (frontend; aquí: contrato sin
   sugerencias y memoria de 12 turnos — el timeout vive en el frontend).
2. sesión admin / JWT (sin cambio de código: decisión de Rubén).
3. seguimiento sin arrastre de tema («¿Y el de Crecimiento?»).
4. noticias que nunca tocaban el RSS (la biblioteca las interceptaba).
5. preguntas predeterminadas / sugerencias (ya no se devuelven).

Además: más acciones seguras con confirmación (listar notas/tareas,
herramientas, rentabilidad con la fórmula real de Estudiar) y resumen
de módulo ampliado («¿qué hace el módulo X?»).
"""
import uuid

import pytest

from app.api.asistente import (
    HISTORIAL_MAX_TURNOS,
    _expandir_seguimiento,
    _ultimo_tema,
    asistente_limiter,
)
from app.models.tables import BusinessNote, BusinessTask

BASE = "/api/asistente"


def _uid(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


@pytest.fixture(autouse=True)
def _clear_limiter():
    asistente_limiter.clear()
    yield
    asistente_limiter.clear()


def _chat(client, headers, mensaje: str, historial=None):
    asistente_limiter.clear()
    payload = {"mensaje": mensaje}
    if historial is not None:
        payload["historial"] = historial
    return client.post(f"{BASE}/chat", json=payload, headers=headers)


# ------------------------------------------------------- causa 3: seguimiento --

def test_seguimiento_plan_crecimiento_responde_sobre_crecimiento(
        client, admin_headers):
    """«¿Y el de Crecimiento?» tras preguntar por Esencial responde
    sobre Crecimiento ($49), no «No sé»."""
    r = _chat(client, admin_headers, "¿Cuánto vale el plan Esencial?")
    assert r.status_code == 200, r.text
    assert r.json()["accion"]["tipo"] == "planes"
    assert "$19" in r.json()["respuesta"]
    historial = [
        {"rol": "usuario", "texto": "¿Cuánto vale el plan Esencial?"},
        {"rol": "asistente", "texto": r.json()["respuesta"]},
    ]
    r = _chat(client, admin_headers, "¿Y el de Crecimiento?",
              historial=historial)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "planes", body
    assert "Crecimiento" in body["respuesta"]
    assert "$49" in body["respuesta"]
    assert body["sin_respuesta"] is False


def test_expandir_seguimiento_unidad():
    historial = [
        {"rol": "usuario", "texto": "¿Cuánto vale el plan Esencial?"},
        {"rol": "asistente", "texto": "Esencial: $19/mes."},
    ]
    assert _ultimo_tema(historial) == ("planes", None)
    assert _expandir_seguimiento("y el de crecimiento", historial) == (
        "plan y el de crecimiento")
    # Sin seguimiento no se toca la norma.
    assert _expandir_seguimiento("cuanto vale el plan esencial",
                                 historial) == "cuanto vale el plan esencial"
    # Noticias: el seguimiento hereda el tema anterior.
    hist_noticias = [
        {"rol": "usuario", "texto": "¿Qué noticias hay de bitcoin hoy?"},
        {"rol": "asistente", "texto": "Últimas noticias (Google News): ..."},
    ]
    assert _ultimo_tema(hist_noticias) == ("noticias", "bitcoin")
    assert _expandir_seguimiento("y de ethereum", hist_noticias) == (
        "noticias de ethereum")


def test_historial_max_turnos_es_12():
    assert HISTORIAL_MAX_TURNOS == 12


# ------------------------------------------------------- causa 4: noticias RSS --

_RSS = {
    "nombre": "Google News (RSS)",
    "url": "https://news.google.com/rss/search?q=bitcoin&hl=es-419&gl=US&ceid=US:es-419",
    "texto": ("Últimas noticias (Google News):\n"
              "- Bitcoin supera un máximo (2026-11-26)"),
    "publicado_en": "2026-11-26T10:00:00+00:00",
    "items": [{"titulo": "Bitcoin supera un máximo",
               "enlace": "https://example.com/n1",
               "publicado_en": "2026-11-26T10:00:00+00:00"}],
}


def test_noticias_bitcoin_usa_rss_no_biblioteca(
        client, admin_headers, monkeypatch):
    """«¿Qué noticias hay de bitcoin hoy?» toca el RSS (mock) y NO
    devuelve enlaces de la biblioteca local."""
    monkeypatch.setattr(
        "app.api.asistente.buscar_en_internet", lambda q: dict(_RSS))
    r = _chat(client, admin_headers, "¿Qué noticias hay de bitcoin hoy?")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "internet", body
    assert "Google News" in body["respuesta"]
    assert "Bitcoin supera un máximo" in body["respuesta"]
    assert body["confianza"] == 55
    assert "En Estudiar encontré" not in body["respuesta"]
    assert body["sugerencias"] == []


def test_noticias_sin_rss_no_inventa_biblioteca(
        client, admin_headers, monkeypatch):
    """Si el RSS (y el resto de Internet) no responde, «No sé»
    honesto: nunca enlaces de Estudiar como si fueran noticias."""
    monkeypatch.setattr(
        "app.api.asistente.buscar_en_internet", lambda q: None)
    r = _chat(client, admin_headers, "¿Qué noticias hay de bitcoin hoy?")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["sin_respuesta"] is True
    assert "En Estudiar encontré" not in body["respuesta"]


# ------------------------------------------------------- causa 5: sin sugerencias --

def test_chat_no_devuelve_sugerencias_en_ninguna_ruta(
        client, admin_headers):
    for mensaje in ("¿Qué puedes hacer?", "¿Qué hay nuevo?",
                    "¿Qué clases hay?", "¿Cuánto vale el plan Esencial?"):
        r = _chat(client, admin_headers, mensaje)
        assert r.status_code == 200, (mensaje, r.text)
        assert r.json()["sugerencias"] == [], (mensaje, r.json())


# ------------------------------------------------------- C: más acciones seguras --

def test_listar_notas_y_tareas_admin(client, admin_headers, app):
    texto_nota = _uid("ChatFix-Nota")
    r = _chat(client, admin_headers, f"Crea una nota: {texto_nota}")
    assert r.json()["accion"]["tipo"] == "crear_nota", r.text
    r = _chat(client, admin_headers, "¿Qué notas tengo?")
    assert r.json()["accion"]["tipo"] == "listar_notas", r.text
    assert texto_nota in r.json()["respuesta"]

    texto_tarea = _uid("ChatFix-Tarea")
    r = _chat(client, admin_headers, f"Crea una tarea: {texto_tarea}")
    assert r.json()["accion"]["tipo"] == "crear_tarea", r.text
    r = _chat(client, admin_headers, "¿Qué tareas tengo pendientes?")
    assert r.json()["accion"]["tipo"] == "listar_tareas", r.text
    assert texto_tarea in r.json()["respuesta"]
    # Limpieza: no dejar rastro en la BD compartida.
    from app.database import get_db as _get_db
    gen = app.dependency_overrides[_get_db]()
    db = next(gen)
    try:
        db.query(BusinessNote).filter(
            BusinessNote.title == texto_nota).delete()
        db.query(BusinessTask).filter(
            BusinessTask.title == texto_tarea).delete()
        db.commit()
    finally:
        try:
            next(gen)
        except StopIteration:
            pass


def test_herramientas_lista_las_6(client, admin_headers):
    r = _chat(client, admin_headers, "¿Qué herramientas hay en Estudiar?")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "herramientas", body
    assert len(body["accion"]["datos"]["herramientas"]) == 6
    assert any(h["id"] == "herramienta:rentabilidad"
               for h in body["accion"]["datos"]["herramientas"])


def test_rentabilidad_misma_formula_que_estudiar(client, admin_headers):
    """I=1000, CV=200, CF=300 -> CT=500, MN=500, R=100%, PE=375.
    Misma fórmula que lib/rentabilidad.ts (frontend)."""
    r = _chat(client, admin_headers,
              "Calcula la rentabilidad con ingresos 1000, "
              "costos variables 200 y costos fijos 300")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "rentabilidad", body
    datos = body["accion"]["datos"]
    assert datos["rentabilidad_pct"] == 100.0
    assert datos["margen_neto"] == 500.0
    assert datos["costos_totales"] == 500.0
    assert datos["punto_equilibrio"] == 375.0
    assert "100.0%" in body["respuesta"]


def test_rentabilidad_sin_numeros_los_pide_no_inventa(
        client, admin_headers):
    r = _chat(client, admin_headers, "Calcula la rentabilidad de mi negocio")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "rentabilidad", body
    assert body["accion"]["datos"]["faltan_datos"] is True
    assert "ingresos" in body["respuesta"]


def test_resumen_modulo_que_hace(client, admin_headers):
    r = _chat(client, admin_headers, "¿Qué hace el módulo Estudiar?")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["accion"]["tipo"] == "resumen_modulo", body
    assert "Estudiar" in body["respuesta"]


def test_capacidades_incluye_nuevos_comandos(client, admin_headers):
    r = client.get(f"{BASE}/capacidades", headers=admin_headers)
    assert r.status_code == 200, r.text
    ids = {c["id"] for c in r.json()["comandos"]}
    assert {"noticias", "listar_notas", "listar_tareas",
            "herramientas", "rentabilidad"} <= ids
