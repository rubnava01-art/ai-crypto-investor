"""Asesoría de Deudas (2026-12-21): calculadora con números
conocidos (misma matemática que el frontend), semáforo tras
vivienda y PDF del plan solo con sesión (401 sin token, 403
invitado, 200 con sesión), patrón Empresa/Grants USA."""

from app.api.asesoria_deudas import (
    DeudaIn,
    PlanDeudasIn,
    resumen_plan,
    semaforo,
    simular,
)
from app.core.security import create_guest_token

EJEMPLO = [
    DeudaIn(nombre="Tarjeta 1", saldo=5000, apr=22.99, pagoMinimo=125),
    DeudaIn(nombre="Tarjeta 2", saldo=3000, apr=26.99, pagoMinimo=75),
    DeudaIn(nombre="Mastercard", saldo=10000, apr=18.99, pagoMinimo=250),
    DeudaIn(nombre="Tarjeta 4", saldo=7000, apr=24.99, pagoMinimo=175),
    DeudaIn(nombre="Tarjeta 5", saldo=5000, apr=21.99, pagoMinimo=125),
    DeudaIn(nombre="Tarjeta 6", saldo=7000, apr=29.99, pagoMinimo=175),
    DeudaIn(nombre="Préstamo personal", saldo=4000, apr=11.99, pagoMinimo=300),
]

PAYLOAD = {
    "deudas": [d.model_dump() for d in EJEMPLO],
    "ingreso": 2167,
    "vivienda": 500,
    "extra": 100,
    "lang": "es",
}


def _guest_headers() -> dict:
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def test_ejemplo_generico_resumen_y_semaforo():
    r = resumen_plan(PlanDeudasIn(**PAYLOAD))
    assert r["total"] == 41000
    assert r["minimos"] == 1225
    assert r["disponible"] == 1667
    assert r["queda"] == 442
    assert r["pct_disponible"] == 73.49
    assert r["semaforo"] == "critico"


def test_escenarios_numeros_conocidos_ejemplo():
    r = resumen_plan(PlanDeudasIn(**PAYLOAD))
    assert r["escenarios"]["minimos"]["meses"] == 325
    assert r["escenarios"]["minimos"]["interes"] == 77652.97
    assert r["escenarios"]["avalancha"]["meses"] == 48
    assert r["escenarios"]["avalancha"]["interes"] == 21510.51
    assert r["escenarios"]["bolaNieve"]["meses"] == 49
    assert r["escenarios"]["bolaNieve"]["interes"] == 23147.09
    orden = [o["nombre"] for o in r["escenarios"]["avalancha"]["orden"]]
    assert orden.index("Tarjeta 6") < orden.index("Mastercard")
    assert orden[-1] == "Mastercard"


def test_escenarios_caso_chico_y_distincion():
    chico = [
        DeudaIn(nombre="A", saldo=1000, apr=12, pagoMinimo=50),
        DeudaIn(nombre="B", saldo=500, apr=24, pagoMinimo=25),
    ]
    assert simular(chico, 0, "minimos")["meses"] == 26
    assert simular(chico, 0, "minimos")["interes"] == 266.28
    assert simular(chico, 100, "avalancha")["meses"] == 10
    assert simular(chico, 100, "avalancha")["interes"] == 90.4

    contraste = [
        DeudaIn(nombre="Grande cara", saldo=3000, apr=30, pagoMinimo=75),
        DeudaIn(nombre="Pequeña barata", saldo=500, apr=6, pagoMinimo=25),
    ]
    assert simular(contraste, 100, "avalancha")["interes"] == 994.14
    bola = simular(contraste, 100, "bolaNieve")
    assert bola["interes"] == 1117.06
    assert bola["orden"][0] == {"nombre": "Pequeña barata", "mes": 5}


def test_semaforo_bordes():
    assert semaforo(300, 1000) == "saludable"
    assert semaforo(301, 1000) == "riesgo"
    assert semaforo(500, 1000) == "riesgo"
    assert semaforo(501, 1000) == "critico"
    assert semaforo(100, 0) == "critico"
    assert semaforo(0, 1000) == "saludable"


def test_minimo_que_no_cubre_interes_no_termina():
    deuda = [DeudaIn(nombre="X", saldo=7000, apr=31.99, pagoMinimo=175)]
    assert simular(deuda, 0, "minimos")["meses"] is None


def test_pdf_requires_auth(client):
    r = client.post("/api/asesoria-deudas/plan.pdf", json=PAYLOAD)
    assert r.status_code == 401, r.text


def test_pdf_guest_forbidden(client):
    r = client.post(
        "/api/asesoria-deudas/plan.pdf", json=PAYLOAD, headers=_guest_headers()
    )
    assert r.status_code == 403, r.text


def test_pdf_session_downloads_plan(client, admin_headers, viewer_headers):
    for h in (admin_headers, viewer_headers):
        r = client.post("/api/asesoria-deudas/plan.pdf", json=PAYLOAD, headers=h)
        assert r.status_code == 200, r.text
        assert r.headers["content-type"].startswith("application/pdf")
        assert r.content[:4] == b"%PDF"
        assert len(r.content) > 2_000
        assert r.headers["cache-control"] == "private, no-store"
        # El plan recalculado viaja en el PDF (texto WinAnsi).
        assert b"41,000" in r.content
        assert b"Mastercard" in r.content
        assert b"NFCC" in r.content


def test_pdf_sin_deudas_validas_422(client, admin_headers):
    payload = dict(PAYLOAD)
    payload["deudas"] = [
        {"nombre": "Vacia", "saldo": 0, "apr": 20, "pagoMinimo": 0}
    ]
    r = client.post("/api/asesoria-deudas/plan.pdf", json=payload,
                    headers=admin_headers)
    assert r.status_code == 422, r.text


def test_asistente_responde_asesoria_deudas(client, admin_headers):
    from app.api.asistente import asistente_limiter

    asistente_limiter.clear()
    r = client.post(
        "/api/asistente/chat",
        headers=admin_headers,
        json={"mensaje": "¿Cómo salgo de mis deudas de tarjetas?"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    texto = body.get("respuesta", "") + str(body.get("accion", ""))
    assert "asesoria-deudas" in texto, body
    assert "NFCC" in texto, body
