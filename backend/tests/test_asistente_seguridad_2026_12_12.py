"""Endurecimiento del chat autónomo (auditoría Nukitch 2026-12-12,
aprobado por Rubén): (1) una cita pendiente de visitante no bloquea
ni revela ocupación y el solape con una confirmada solo se marca
para el admin; (2) un invitado no muta fichas CRM existentes (la
interacción queda en auditoría pendiente de revisión); (3) topes
anti-spam por IP e identidad + dedupe de reenvíos idénticos.
Sin Internet real."""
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
from app.models.tables import Appointment, AuditLog, Contact

CHAT = "/api/asistente/chat"


def _limpiar_todo():
    asistente_limiter.clear()
    guest_chat_limiter.clear()
    guest_lead_ip_limiter.clear()
    guest_lead_ip_day_limiter.clear()
    guest_lead_identity_limiter.clear()
    guest_cita_ip_limiter.clear()
    guest_cita_ip_day_limiter.clear()
    asistente_api._LEAD_RECIENTE.clear()


def _guest():
    _limpiar_todo()
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def _chat(client, headers, mensaje):
    # Solo se limpian los limiters de chat (5/min): los de lead/cita
    # deben acumular dentro de cada test para probar los topes.
    asistente_limiter.clear()
    guest_chat_limiter.clear()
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
    return f"seg-{uuid.uuid4().hex[:8]}@ejemplo.com"


def _audits(db, action, entity_id=None):
    q = db.query(AuditLog).filter(AuditLog.action == action)
    if entity_id is not None:
        q = q.filter(AuditLog.entity_id == str(entity_id))
    return q.all()


def test_invitado_no_muta_contacto_existente(client, app):
    email = _email()
    db, gen = _db(app)
    try:
        real = Contact(name="Cliente Real", email=email,
                       phone="5559998888", source="manual",
                       status="cliente", tags=["vip"],
                       notes="Nota original del admin.")
        db.add(real)
        db.commit()
        db.refresh(real)
        real_id = real.id
    finally:
        _close(gen)

    r = _chat(client, _guest(),
              f"Soy Impostor Falso, {email}, mi teléfono es 5550001111. "
              "Me interesa el plan Negocio Total")
    body = r.json()
    assert body["accion"]["tipo"] == "lead_capturado", body
    assert body["accion"]["datos"]["nuevo"] is False
    assert "anotado para revisión" in body["respuesta"]

    db, gen = _db(app)
    try:
        c = db.query(Contact).filter(Contact.id == real_id).one()
        # Ficha intacta: ni estado, ni tags, ni notas, ni campos.
        assert c.name == "Cliente Real"
        assert c.phone == "5559998888"
        assert c.status == "cliente"
        assert c.tags == ["vip"]
        assert c.notes == "Nota original del admin."
        assert db.query(Contact).filter(Contact.email == email).count() == 1
        # La interacción sí quedó registrada para revisión del admin.
        revisiones = _audits(
            db, "asistente.lead_repetido_pendiente_revision", real_id)
        assert len(revisiones) == 1
        assert revisiones[0].details_json["nombre_reclamado"] == "Impostor Falso"
        assert revisiones[0].details_json["phone_reclamado"] == "5550001111"
    finally:
        _close(gen)


def test_cita_solapa_confirmada_no_revela_ocupacion(client, app):
    h = _guest()
    email = _email()
    r = _chat(client, h,
              f"Quiero una cita mañana a las 10:00. Soy Luis Gómez, {email}")
    assert r.json()["accion"]["tipo"] == "cita_solicitada"

    # El admin confirma esa cita; otro visitante pide el mismo horario.
    db, gen = _db(app)
    try:
        appt = (db.query(Appointment)
                .join(Contact, Appointment.contact_id == Contact.id)
                .filter(Contact.email == email).one())
        appt.status = "confirmada"
        db.commit()
        confirmada_id = appt.id
    finally:
        _close(gen)

    email2 = _email()
    r = _chat(client, h,
              f"Quiero una cita mañana a las 10:00. Soy María Ruiz, {email2}")
    body = r.json()
    # Respuesta genérica: pendiente, sin confirmar ni negar ocupación.
    assert body["accion"]["tipo"] == "cita_solicitada", body
    assert body["accion"]["datos"]["status"] == "pendiente"
    assert "conflicto" not in body["accion"]["datos"]
    assert "ya tiene una cita" not in body["respuesta"]
    assert "ocupado" not in body["respuesta"].lower()

    db, gen = _db(app)
    try:
        nueva = (db.query(Appointment)
                 .join(Contact, Appointment.contact_id == Contact.id)
                 .filter(Contact.email == email2).one())
        assert nueva.status == "pendiente"
        # El conflicto queda marcado SOLO para el admin.
        assert f"Solapa con cita confirmada #{confirmada_id}" in nueva.notes
        audits = _audits(db, "asistente.cita_solicitada", nueva.id)
        assert len(audits) == 1
        assert audits[0].details_json["solapa_confirmada_id"] == confirmada_id
    finally:
        _close(gen)


def test_dedupe_lead_identico_no_reescribe(client, app):
    h = _guest()
    email = _email()
    mensaje = f"Soy Ana Pérez, {email}. Me interesa el plan Crecimiento"
    r = _chat(client, h, mensaje)
    assert r.json()["accion"]["datos"]["nuevo"] is True
    r = _chat(client, h, mensaje)
    body = r.json()
    assert body["accion"]["tipo"] == "lead_capturado", body
    assert body["accion"]["datos"].get("duplicado") is True

    db, gen = _db(app)
    try:
        rows = db.query(Contact).filter(Contact.email == email).all()
        assert len(rows) == 1
        # Solo la auditoría de creación: el reenvío idéntico no
        # genera ni filas ni auditoría nueva.
        assert len(_audits(db, "asistente.lead_creado", rows[0].id)) == 1
        assert _audits(
            db, "asistente.lead_repetido_pendiente_revision",
            rows[0].id) == []
    finally:
        _close(gen)


def test_limite_leads_por_ip(client, app):
    h = _guest()
    nombres = ["Ana Pérez", "Luis Gómez", "María Ruiz", "Juan López",
               "Eva Torres", "Omar Díaz"]
    emails = [_email() for _ in nombres]
    for nombre, email in zip(nombres[:5], emails[:5]):
        r = _chat(client, h,
                  f"Soy {nombre}, {email}. Me interesa el plan Esencial")
        assert r.json()["accion"]["datos"]["nuevo"] is True, r.json()
    # El 6.º en la misma hora supera el tope por IP (5/hora).
    r = _chat(client, h,
              f"Soy {nombres[5]}, {emails[5]}. Me interesa el plan Esencial")
    body = r.json()
    assert body["accion"]["tipo"] == "limite_alcanzado", body

    db, gen = _db(app)
    try:
        assert db.query(Contact).filter(
            Contact.email == emails[5]).count() == 0
    finally:
        _close(gen)


def test_limite_identidad_lead(client, app):
    h = _guest()
    email = _email()
    intereses = ["el plan Esencial", "el plan Crecimiento", "la Academia"]
    for interes in intereses:
        r = _chat(client, h, f"Soy Ana Pérez, {email}. Me interesa {interes}")
        assert r.json()["accion"]["tipo"] == "lead_capturado", r.json()
    # 4.º envío del mismo email en el día: tope por identidad (3/día).
    r = _chat(client, h, f"Soy Ana Pérez, {email}. Me interesa el Pack")
    assert r.json()["accion"]["tipo"] == "limite_alcanzado", r.json()

    db, gen = _db(app)
    try:
        c = db.query(Contact).filter(Contact.email == email).one()
        assert len(_audits(db, "asistente.lead_creado", c.id)) == 1
        assert len(_audits(
            db, "asistente.lead_repetido_pendiente_revision", c.id)) == 2
    finally:
        _close(gen)


def test_citas_dedupe_y_tope_pendientes(client, app):
    h = _guest()
    email = _email()
    base = "Quiero una cita mañana a las {hora}. Soy Luis Gómez, " + email

    r = _chat(client, h, base.format(hora="10:00"))
    assert r.json()["accion"]["tipo"] == "cita_solicitada"
    # Reenvío idéntico: no crea otra fila.
    r = _chat(client, h, base.format(hora="10:00"))
    assert r.json()["accion"]["datos"].get("duplicado") is True, r.json()
    for hora in ("12:00", "14:00"):
        r = _chat(client, h, base.format(hora=hora))
        assert r.json()["accion"]["tipo"] == "cita_solicitada", r.json()
    # 4.ª solicitud futura: tope de 3 pendientes por contacto.
    r = _chat(client, h, base.format(hora="16:00"))
    assert r.json()["accion"]["tipo"] == "limite_alcanzado", r.json()

    db, gen = _db(app)
    try:
        appts = (db.query(Appointment)
                 .join(Contact, Appointment.contact_id == Contact.id)
                 .filter(Contact.email == email).all())
        assert len(appts) == 3
        assert all(a.status == "pendiente" for a in appts)
    finally:
        _close(gen)
