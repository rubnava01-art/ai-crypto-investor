"""Autonomía del chat (orden de Rubén 2026-12-11): lead al CRM,
solicitud de cita de visitante, recomendaciones con datos reales,
handoff humano y caché de respuestas frecuentes. Sin Internet real."""
import time
import uuid

from app.api import asistente as asistente_api
from app.api.asistente import asistente_limiter
from app.core.rate_limit import (
    guest_chat_limiter,
    guest_cita_ip_day_limiter,
    guest_cita_ip_limiter,
    guest_lead_identity_limiter,
    guest_lead_ip_day_limiter,
    guest_lead_ip_limiter,
)
from app.core.security import create_guest_token
from app.database import get_db
from app.models.tables import Appointment, AuditLog, Contact, Course

CHAT = "/api/asistente/chat"


def _limpiar_limites():
    asistente_limiter.clear()
    guest_chat_limiter.clear()
    guest_lead_ip_limiter.clear()
    guest_lead_ip_day_limiter.clear()
    guest_lead_identity_limiter.clear()
    guest_cita_ip_limiter.clear()
    guest_cita_ip_day_limiter.clear()
    asistente_api._LEAD_RECIENTE.clear()


def _guest():
    _limpiar_limites()
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def _chat(client, headers, mensaje):
    _limpiar_limites()
    return client.post(CHAT, json={"mensaje": mensaje}, headers=headers)


def _db(app):
    gen = app.dependency_overrides[get_db]()
    return next(gen), gen


def _close(gen):
    try:
        next(gen)
    except StopIteration:
        pass


def _email():
    return f"lead-{uuid.uuid4().hex[:8]}@ejemplo.com"


def test_lead_pide_datos_y_captura_sin_duplicar(client, app):
    h = _guest()
    r = _chat(client, h, "Quiero que me contacten")
    assert r.status_code == 200, r.text
    assert r.json()["accion"]["tipo"] == "pedir_datos"

    email = _email()
    r = _chat(client, h, f"Soy Ana Pérez, {email}. Me interesa el plan Crecimiento")
    body = r.json()
    assert body["accion"]["tipo"] == "lead_capturado", body
    assert body["accion"]["datos"]["nuevo"] is True
    assert "Ana Pérez" in body["respuesta"] and email in body["respuesta"]

    # Mismo email otra vez: no duplica y NO muta la ficha existente
    # (Nukitch 2026-12-12): ni teléfono, ni notas, ni estado; la
    # interacción queda en auditoría pendiente de revisión.
    r = _chat(client, h, f"Soy Ana Pérez, {email}, mi teléfono es 5551234567")
    body = r.json()
    assert body["accion"]["datos"]["nuevo"] is False, body
    assert "anotado para revisión" in body["respuesta"]

    db, gen = _db(app)
    try:
        rows = db.query(Contact).filter(Contact.email == email).all()
        assert len(rows) == 1
        c = rows[0]
        assert c.source == "chat" and c.status == "interesado"
        assert "chat" in (c.tags or [])
        assert c.phone == ""  # el invitado no rellena campos ajenos
        assert "crecimiento" in c.notes
        assert "5551234567" not in c.notes
        revisiones = (db.query(AuditLog)
                      .filter(AuditLog.action ==
                              "asistente.lead_repetido_pendiente_revision",
                              AuditLog.entity_id == str(c.id)).all())
        assert len(revisiones) == 1
        assert revisiones[0].details_json["phone_reclamado"] == "5551234567"
    finally:
        _close(gen)


def test_lead_datos_invalidos_no_guarda(client, app):
    h = _guest()
    r = _chat(client, h, "Soy Ana Pérez, mi correo es ana@invalido")
    assert r.json()["accion"]["tipo"] == "pedir_datos"
    db, gen = _db(app)
    try:
        assert db.query(Contact).filter(
            Contact.email.like("%invalido%")).count() == 0
    finally:
        _close(gen)


def test_cita_visitante_pendiente_sin_revelar_ocupacion(client, app):
    h = _guest()
    # Sin datos: pide lo que falta, no crea nada.
    r = _chat(client, h, "Quiero una cita")
    assert r.json()["accion"]["tipo"] == "pedir_datos"
    assert "pendiente de confirmación" in r.json()["respuesta"]

    email = _email()
    r = _chat(client, h,
              f"Quiero una cita mañana a las 10:00. Soy Luis Gómez, {email}")
    body = r.json()
    assert body["accion"]["tipo"] == "cita_solicitada", body
    assert body["accion"]["datos"]["status"] == "pendiente"
    assert "PENDIENTE de confirmación" in body["respuesta"]

    # Mismo horario para otra persona (Nukitch 2026-12-12): la
    # solicitud pendiente NO bloquea ni revela ocupación; también
    # queda pendiente y la respuesta es la misma genérica.
    email2 = _email()
    r = _chat(client, h,
              f"Quiero una cita mañana a las 10:00. Soy María Ruiz, {email2}")
    body = r.json()
    assert body["accion"]["tipo"] == "cita_solicitada", body
    assert body["accion"]["datos"]["status"] == "pendiente"
    assert "conflicto" not in body["accion"]["datos"]
    assert "ya tiene una cita" not in body["respuesta"]
    assert "ocupado" not in body["respuesta"].lower()

    db, gen = _db(app)
    try:
        for em in (email, email2):
            appts = (db.query(Appointment)
                     .join(Contact, Appointment.contact_id == Contact.id)
                     .filter(Contact.email == em).all())
            assert len(appts) == 1
            assert appts[0].status == "pendiente"
            assert "Solicitud desde el chat" in appts[0].notes
    finally:
        _close(gen)


def test_planes_productos_servicios_datos_reales(client, app):
    h = _guest()
    r = _chat(client, h, "¿Qué planes hay?")
    body = r.json()
    assert body["accion"]["tipo"] == "planes"
    precios = {p["nombre"]: p["precio_mensual_usd"]
               for p in body["accion"]["datos"]["planes"]}
    assert precios == {"Esencial": 19, "Crecimiento": 49, "Negocio Total": 99}
    assert "14 días" in body["respuesta"]
    assert "no hay cobro en línea" in body["respuesta"]  # redacción del handler del remoto

    db, gen = _db(app)
    try:
        if db.query(Course).count() == 0:
            from app.api.academy import seed_academy_catalog
            seed_academy_catalog(db)
    finally:
        _close(gen)
    asistente_api._CACHE_FRECUENTES.pop("productos", None)
    r = _chat(client, h, "¿Qué productos venden?")
    body = r.json()
    assert body["accion"]["tipo"] == "productos", body
    productos = {p["slug"]: p for p in body["accion"]["datos"]["productos"]}
    assert productos["pack-creador-completo"]["precio_usd"] == 59.99
    assert productos["academia-habilidades-negocio"]["precio_usd"] == 400.0
    assert productos["manual-ia-emprendedores"]["precio_usd"] == 19.99
    assert "no hay pago instantáneo" in body["respuesta"]

    r = _chat(client, h, "¿Qué servicios ofrecen?")
    assert r.json()["accion"]["tipo"] == "servicios"
    assert "/contacto" in r.json()["respuesta"]


def test_handoff_humano_sin_numero_publicado(client, monkeypatch):
    monkeypatch.delenv("WHATSAPP_CONTACTO", raising=False)
    r = _chat(client, _guest(), "Quiero hablar con una persona")
    body = r.json()
    assert body["accion"]["tipo"] == "humano"
    assert "/contacto" in body["respuesta"]
    assert "wa.me" not in body["respuesta"]

    monkeypatch.setenv("WHATSAPP_CONTACTO", "15551234567")
    r = _chat(client, _guest(), "Quiero hablar con una persona")
    assert "https://wa.me/15551234567" in r.json()["respuesta"]


def test_cache_frecuentes_rapida_y_sin_mutar(client):
    # Medición real: la segunda respuesta de servicios sale de caché
    # (planes lo responde el handler del remoto con datos en vivo).
    asistente_api._CACHE_FRECUENTES.clear()
    t0 = time.perf_counter()
    primera = asistente_api._h_servicios()
    t_primera = time.perf_counter() - t0
    primera["confianza"] = 1  # mutar la copia no debe ensuciar la caché
    t0 = time.perf_counter()
    segunda = asistente_api._h_servicios()
    t_cache = time.perf_counter() - t0
    assert segunda["confianza"] is None
    assert segunda["respuesta"] == primera["respuesta"]
    print(f"\nservicios primera={t_primera*1000:.3f}ms cache={t_cache*1000:.3f}ms")
    assert t_cache < 0.05  # holgado: es un dict en memoria
