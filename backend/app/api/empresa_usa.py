"""Pack Empresa USA (2026-12-20): PDF de la checklist de 7 pasos.

Imán de registro del pack gratuito: la página y la checklist
interactiva son públicas, pero el PDF descargable exige sesión
registrada, igual que los PDFs de Academia (orden de Rubén
2026-12-17: sin token 401, invitado 403). El archivo viaja como
base64 texto (`empresa-usa-checklist.pdf.b64`) porque el pipeline
de despliegue solo acepta UTF-8; se materializa al primer uso con
el mismo patrón de academy.ensure_pdf_file.
"""

from __future__ import annotations

import base64
import logging
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.core.security import get_current_user
from app.models.tables import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/empresa-usa", tags=["empresa-usa"])

PDF_DIR = Path(__file__).resolve().parent.parent / "assets" / "pdfs"
PDF_FILENAME = "empresa-usa-checklist.pdf"


def ensure_checklist_pdf() -> Path | None:
    """Return the checklist PDF path, materializing from .b64 if needed.

    Idempotent and never raises: on failure logs and returns None so
    the caller answers its usual 404.
    """
    path = PDF_DIR / PDF_FILENAME
    if path.is_file():
        return path
    b64_path = PDF_DIR / f"{PDF_FILENAME}.b64"
    if not b64_path.is_file():
        return None
    try:
        data = base64.b64decode(b64_path.read_text(encoding="ascii"))
        path.write_bytes(data)
        logger.info("Materialized PDF %s from its base64 source", PDF_FILENAME)
    except Exception:  # defensive: a corrupt .b64 must not break downloads
        logger.exception("Failed to materialize PDF %s from base64", PDF_FILENAME)
        return None
    return path if path.is_file() else None


@router.get("/checklist.pdf")
def download_checklist_pdf(user: User = Depends(get_current_user)):
    """Serve the Empresa USA checklist PDF — solo con sesión registrada.

    Sin token la respuesta es 401 y como invitado 403, el mismo
    contrato que los PDFs de Academia.
    """
    path = ensure_checklist_pdf()
    if path is None:
        raise HTTPException(status_code=404, detail="PDF file not available")
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=PDF_FILENAME,
        # Contenido tras sesión: nunca cacheable por intermediarios.
        headers={"Cache-Control": "private, no-store"},
    )
