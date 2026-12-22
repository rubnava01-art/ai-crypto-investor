"""Certificados verificables (2026-12-21; arreglo Nukitch 2026-12-22).

Emisión real con registro SOLO contra progreso en servidor
(`curso_progreso`): lesson_ids/confirmed/holder_name del cliente se
ignoran. Verificación pública por ID y revocación admin. La vista
previa de administrador no crea registro verificable.
"""

import re

from app.api.certificados import DIPLOMADO_LECCIONES
from app.core.security import create_guest_token

TODAS = sorted(DIPLOMADO_LECCIONES)


def _guest_headers() -> dict:
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def _emitir(client, headers, **extra):
    payload = {
        "course_slug": "diplomado-ia",
        "holder_name": "Alumna Ejemplo",
        "lesson_ids": TODAS,
    }
    payload.update(extra)
    return client.post("/api/certificados/emitir", json=payload, headers=headers)


def _sincronizar(client, headers, lesson_ids, course_slug="diplomado-ia"):
    return client.post(
        "/api/progreso/sincronizar",
        json={"course_slug": course_slug, "lesson_ids": lesson_ids},
        headers=headers,
    )


def test_autoemision_sin_progreso_en_servidor_rechazada(client, viewer_headers):
    # Hallazgo Nukitch: enviar las 24 lecciones desde el cliente ya
    # NO basta; sin progreso registrado en servidor es 422.
    r = _emitir(client, viewer_headers)
    assert r.status_code == 422, r.text
    # Progreso parcial en servidor tampoco basta.
    parcial = _sincronizar(client, viewer_headers, TODAS[:-1])
    assert parcial.status_code == 200, parcial.text
    assert len(parcial.json()["lesson_ids"]) == 23
    r2 = _emitir(client, viewer_headers)
    assert r2.status_code == 422, r2.text


def test_emitir_diplomado_completo_crea_id_verificable(client, viewer_headers):
    sync = _sincronizar(client, viewer_headers, TODAS)
    assert sync.status_code == 200, sync.text
    assert sync.json()["total"] == 24
    r = _emitir(client, viewer_headers)
    assert r.status_code == 200, r.text
    cert = r.json()
    assert re.match(r"^GROW-IA-\d{4}-[A-Z0-9]{6}$", cert["public_id"])
    assert cert["status"] == "vigente"
    assert cert["course_title"] == "Diplomado de Inteligencia Artificial"
    assert cert["verify_path"] == f"/verificar/{cert['public_id']}"

    v = client.get(f"/api/certificados/verificar/{cert['public_id']}")
    assert v.status_code == 200, v.text
    datos = v.json()
    assert datos["found"] is True
    assert datos["valid"] is True
    # Titular desde la cuenta en servidor (username suiteviewer),
    # nunca el holder_name libre del cliente.
    assert datos["holder_name"] == "suiteviewer"
    assert datos["course_title"] == "Diplomado de Inteligencia Artificial"
    assert datos["issued_at"]


def test_emitir_es_idempotente_no_duplica(client, viewer_headers):
    r1 = _emitir(client, viewer_headers)
    r2 = _emitir(client, viewer_headers)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["public_id"] == r2.json()["public_id"]
    mios = client.get("/api/certificados/mios", headers=viewer_headers)
    assert mios.status_code == 200
    diplomado = [c for c in mios.json() if c["course_slug"] == "diplomado-ia"]
    assert len(diplomado) == 1


def test_holder_name_del_cliente_se_ignora(client, viewer_headers):
    r = _emitir(client, viewer_headers, holder_name="Otra Persona")
    assert r.status_code == 200, r.text
    assert r.json()["holder_name"] == "suiteviewer"


def test_marcar_leccion_invalida_y_curso_desconocido(client, viewer_headers):
    r = client.post(
        "/api/progreso/marcar",
        json={"course_slug": "diplomado-ia", "lesson_id": "no-existe"},
        headers=viewer_headers,
    )
    assert r.status_code == 422, r.text
    r2 = client.post(
        "/api/progreso/marcar",
        json={"course_slug": "otro-curso", "lesson_id": "x"},
        headers=viewer_headers,
    )
    assert r2.status_code == 422, r2.text
    r3 = client.post(
        "/api/progreso/marcar",
        json={"course_slug": "diplomado-ia", "lesson_id": TODAS[0]},
    )
    assert r3.status_code == 401, r3.text


def test_vista_previa_admin_no_emite(client, admin_headers):
    r = _emitir(client, admin_headers, preview=True)
    assert r.status_code == 422, r.text
    mios = client.get("/api/certificados/mios", headers=admin_headers)
    assert mios.status_code == 200
    assert [c for c in mios.json() if c["course_slug"] == "diplomado-ia"] == []


def test_emitir_sin_sesion_401_e_invitado_403(client):
    r = client.post(
        "/api/certificados/emitir",
        json={"course_slug": "diplomado-ia", "holder_name": "X", "lesson_ids": TODAS},
    )
    assert r.status_code == 401, r.text
    r2 = _emitir(client, _guest_headers())
    assert r2.status_code == 403, r2.text


def test_verificar_inexistente_y_formato_invalido(client):
    r = client.get("/api/certificados/verificar/GROW-IA-2026-ZZZZZZ")
    assert r.status_code == 200
    assert r.json()["found"] is False
    r2 = client.get("/api/certificados/verificar/no-es-un-id")
    assert r2.status_code == 200
    assert r2.json()["found"] is False


def test_verificacion_no_expone_datos_privados(client, viewer_headers):
    cert = _emitir(client, viewer_headers).json()
    datos = client.get(f"/api/certificados/verificar/{cert['public_id']}").json()
    assert set(datos.keys()) == {
        "found", "valid", "public_id", "holder_name",
        "course_title", "issued_at", "status",
    }


def test_revocacion_admin_reflejada_en_verificacion(
    client, viewer_headers, admin_headers
):
    cert = _emitir(client, viewer_headers).json()
    pid = cert["public_id"]

    # Un usuario normal no puede revocar ni listar.
    r = client.post(f"/api/certificados/{pid}/revocar", headers=viewer_headers)
    assert r.status_code == 403, r.text
    r = client.get("/api/certificados", headers=viewer_headers)
    assert r.status_code == 403, r.text

    lista = client.get("/api/certificados", headers=admin_headers)
    assert lista.status_code == 200, lista.text
    assert any(c["public_id"] == pid for c in lista.json())

    rev = client.post(f"/api/certificados/{pid}/revocar", headers=admin_headers)
    assert rev.status_code == 200, rev.text
    assert rev.json()["status"] == "revocado"
    assert rev.json()["revoked_at"]

    datos = client.get(f"/api/certificados/verificar/{pid}").json()
    assert datos["found"] is True
    assert datos["valid"] is False
    assert datos["status"] == "revocado"

    # Tras revocar, una nueva emisión crea un ID nuevo (no resucita el revocado).
    nuevo = _emitir(client, viewer_headers)
    assert nuevo.status_code == 200, nuevo.text
    assert nuevo.json()["public_id"] != pid
    assert nuevo.json()["status"] == "vigente"


def test_emitir_clases_sin_completar_rechazado(client, viewer_headers):
    r = client.post(
        "/api/certificados/emitir",
        json={"course_slug": "clases-grabada", "holder_name": "Alumna Ejemplo"},
        headers=viewer_headers,
    )
    assert r.status_code == 422, r.text


def test_emitir_academia_requiere_confirmacion_y_curso_real(client, viewer_headers):
    cursos = client.get("/api/academy/courses", headers=viewer_headers).json()
    assert cursos
    slug = cursos[0]["slug"]
    sin_confirmar = client.post(
        "/api/certificados/emitir",
        json={"course_slug": f"academia:{slug}", "holder_name": "Alumna Ejemplo"},
        headers=viewer_headers,
    )
    assert sin_confirmar.status_code == 422, sin_confirmar.text
    # La bandera confirmed del cliente sola ya no emite (Nukitch).
    solo_bandera = client.post(
        "/api/certificados/emitir",
        json={
            "course_slug": f"academia:{slug}",
            "holder_name": "Alumna Ejemplo",
            "confirmed": True,
        },
        headers=viewer_headers,
    )
    assert solo_bandera.status_code == 422, solo_bandera.text
    marca = client.post(
        "/api/progreso/marcar",
        json={"course_slug": f"academia:{slug}", "lesson_id": "finalizado"},
        headers=viewer_headers,
    )
    assert marca.status_code == 200, marca.text
    ok = client.post(
        "/api/certificados/emitir",
        json={"course_slug": f"academia:{slug}", "holder_name": "Alumna Ejemplo"},
        headers=viewer_headers,
    )
    assert ok.status_code == 200, ok.text
    assert ok.json()["course_title"] == cursos[0]["title"]
    falso = client.post(
        "/api/certificados/emitir",
        json={
            "course_slug": "academia:no-existe",
            "holder_name": "Alumna Ejemplo",
            "confirmed": True,
        },
        headers=viewer_headers,
    )
    assert falso.status_code == 404, falso.text
