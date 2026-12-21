"""Pack Empresa USA (2026-12-20): el PDF de la checklist exige
sesión registrada, igual que los PDFs de Academia."""

from app.api import empresa_usa as empresa_usa_mod
from app.core.security import create_guest_token


def _guest_headers() -> dict:
    token, _gid = create_guest_token()
    return {"Authorization": f"Bearer {token}"}


def test_empresa_usa_pdf_requires_auth(client):
    assert client.get("/api/empresa-usa/checklist.pdf").status_code == 401


def test_empresa_usa_pdf_guest_forbidden(client):
    r = client.get("/api/empresa-usa/checklist.pdf", headers=_guest_headers())
    assert r.status_code == 403, r.text


def test_empresa_usa_pdf_session_downloads(client, admin_headers, viewer_headers):
    for h in (admin_headers, viewer_headers):
        r = client.get("/api/empresa-usa/checklist.pdf", headers=h)
        assert r.status_code == 200, r.text
        assert r.headers["content-type"].startswith("application/pdf")
        assert r.content[:4] == b"%PDF"
        assert len(r.content) > 5_000  # la checklist real, no un stub
        assert r.headers["cache-control"] == "private, no-store"


def test_empresa_usa_pdf_materializes_from_base64(
    client, admin_headers, tmp_path, monkeypatch
):
    # Escenario de producción: solo sobrevivió el .b64 del despliegue.
    import shutil

    real_dir = empresa_usa_mod.PDF_DIR
    shutil.copy(
        real_dir / "empresa-usa-checklist.pdf.b64",
        tmp_path / "empresa-usa-checklist.pdf.b64",
    )
    assert not (tmp_path / "empresa-usa-checklist.pdf").exists()
    monkeypatch.setattr(empresa_usa_mod, "PDF_DIR", tmp_path)

    r = client.get("/api/empresa-usa/checklist.pdf", headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.content[:4] == b"%PDF"
    assert (tmp_path / "empresa-usa-checklist.pdf").exists()


def test_asistente_responde_pack_empresa_usa(client, admin_headers):
    from app.api.asistente import asistente_limiter

    asistente_limiter.clear()
    r = client.post(
        "/api/asistente/chat",
        headers=admin_headers,
        json={"mensaje": "¿Cuánto cuesta abrir una LLC en California?"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    texto = body.get("respuesta", "") + str(body.get("accion", ""))
    assert "empresa-usa" in texto, body
    assert "250k" not in texto or "no promete" in texto, body


def test_grants_usa_pdf_requires_auth(client):
    assert client.get("/api/grants-usa/guia.pdf").status_code == 401


def test_grants_usa_pdf_guest_forbidden(client):
    r = client.get("/api/grants-usa/guia.pdf", headers=_guest_headers())
    assert r.status_code == 403, r.text


def test_grants_usa_pdf_session_downloads(client, admin_headers, viewer_headers):
    for h in (admin_headers, viewer_headers):
        r = client.get("/api/grants-usa/guia.pdf", headers=h)
        assert r.status_code == 200, r.text
        assert r.headers["content-type"].startswith("application/pdf")
        assert r.content[:4] == b"%PDF"
        assert len(r.content) > 5_000
        assert r.headers["cache-control"] == "private, no-store"


def test_asistente_responde_grants_usa(client, admin_headers):
    from app.api.asistente import asistente_limiter

    asistente_limiter.clear()
    r = client.post(
        "/api/asistente/chat",
        headers=admin_headers,
        json={"mensaje": "¿Qué grants hay para mi negocio?"},
    )
    assert r.status_code == 200, r.text
    texto = r.json().get("respuesta", "") + str(r.json().get("accion", ""))
    assert "grants-usa" in texto, r.json()
