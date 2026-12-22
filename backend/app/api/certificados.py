"""Certificados verificables (2026-12-21, orden de Rubén).

Emisión real con registro: al completar un curso con acceso real, la
plataforma crea un ID público único (GROW-IA-2026-XXXXXX) guardado en
`certificados_emitidos`. La verificación es pública por ID (página
/verificar y QR del certificado) y expone solo titular, curso, fecha
y estado — nunca correos ni IDs internos. La vista previa de
administrador no emite: el frontend no llama a emitir en modo admin
y este endpoint rechaza cualquier emisión marcada como vista previa.

Validación de finalización por curso (2026-12-22, arreglo Nukitch:
antes se confiaba en lesson_ids/confirmed del cliente y cualquier
cuenta podía auto-emitirse un certificado a cualquier nombre):
- diplomado-ia: el servidor exige las 24 lecciones registradas en
  `curso_progreso` para la cuenta (ver app/api/progreso_cursos.py).
- clases-grabada / clases-envivo: el servidor comprueba el progreso
  real en EduProgress (100% con al menos una clase).
- academia:<slug>: el curso debe existir y debe constar en servidor
  la atestación de finalización (lección "finalizado" en
  `curso_progreso`, con fecha registrada).
El titular sale de la cuenta en servidor (display_name o username);
cualquier holder_name del cliente se ignora.

Idempotencia: si ya existe un certificado vigente del usuario para el
curso, se devuelve el mismo (no duplica). Si el anterior fue
revocado, se emite uno nuevo.
"""

from __future__ import annotations

import datetime as dt
import logging
import re
import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_admin
from app.database import get_db
from app.models.tables import (
    CertificateRecord,
    Course,
    CourseProgress,
    EduClass,
    EduProgress,
    User,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/certificados", tags=["certificados"])

# Espejo de las 24 lecciones de frontend/lib/diplomado.ts (6 módulos × 4).
DIPLOMADO_LECCIONES = frozenset(
    [
        "f1-que-es-ia", "f2-historia", "f3-mapa", "f4-datos",
        "ml1-tipos", "ml2-algoritmos", "ml3-evaluacion", "ml4-practica",
        "dl1-neuronas", "dl2-gradiente", "dl3-backprop", "dl4-arquitecturas",
        "nlp1-tokens", "nlp2-transformers", "nlp3-prompts", "nlp4-generativa",
        "ag1-agentes", "ag2-rag", "ag3-automatizacion", "ag4-estrategia",
        "et1-sesgos", "et2-privacidad", "et3-regulacion", "et4-proyecto",
    ]
)

DIPLOMADO_TITULO = "Diplomado de Inteligencia Artificial"
CLASES_TITULOS = {
    "clases-grabada": "Clases grabadas de IA",
    "clases-envivo": "Clases en vivo de IA",
}

# Alfabeto sin caracteres ambiguos (0/O, 1/I/L) para leer el ID en voz alta.
_ALFABETO_ID = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
_ID_RE = re.compile(r"^GROW-IA-\d{4}-[A-Z0-9]{6}$")


def _nuevo_public_id(db: Session, year: int) -> str:
    for _ in range(20):
        sufijo = "".join(secrets.choice(_ALFABETO_ID) for _ in range(6))
        candidato = f"GROW-IA-{year}-{sufijo}"
        existe = (
            db.query(CertificateRecord.id)
            .filter(CertificateRecord.public_id == candidato)
            .first()
        )
        if existe is None:
            return candidato
    raise HTTPException(status_code=500, detail="No se pudo generar el ID del certificado")


def _validar_finalizacion(
    db: Session, user: User, course_slug: str, payload: "EmitirIn"
) -> str:
    """Devuelve el título del curso si la finalización es válida."""
    if course_slug == "diplomado-ia":
        hechas = {
            r[0]
            for r in db.query(CourseProgress.lesson_id)
            .filter(
                CourseProgress.user_id == user.id,
                CourseProgress.course_slug == "diplomado-ia",
                CourseProgress.completed.is_(True),
            )
            .all()
        }
        if not DIPLOMADO_LECCIONES.issubset(hechas):
            raise HTTPException(
                status_code=422,
                detail="El Diplomado no está completado al 100%",
            )
        return DIPLOMADO_TITULO
    if course_slug in CLASES_TITULOS:
        kind = course_slug.removeprefix("clases-")
        total = db.query(EduClass).filter(EduClass.kind == kind).count()
        hechas = (
            db.query(EduProgress)
            .join(EduClass, EduClass.id == EduProgress.class_id)
            .filter(
                EduProgress.user_id == user.id,
                EduProgress.completed.is_(True),
                EduClass.kind == kind,
            )
            .count()
        )
        if total == 0 or hechas < total:
            raise HTTPException(
                status_code=422,
                detail="El recorrido de clases no está completado al 100%",
            )
        return CLASES_TITULOS[course_slug]
    if course_slug.startswith("academia:"):
        slug = course_slug.removeprefix("academia:")
        curso = db.query(Course).filter(Course.slug == slug).first()
        if curso is None:
            raise HTTPException(status_code=404, detail="Curso no encontrado")
        atestiguado = (
            db.query(CourseProgress.id)
            .filter(
                CourseProgress.user_id == user.id,
                CourseProgress.course_slug == course_slug,
                CourseProgress.lesson_id == "finalizado",
                CourseProgress.completed.is_(True),
            )
            .first()
        )
        if atestiguado is None:
            raise HTTPException(
                status_code=422,
                detail="Falta la confirmación de finalización registrada en el servidor",
            )
        return curso.title
    raise HTTPException(status_code=422, detail="Curso no certificable")


class EmitirIn(BaseModel):
    course_slug: str = Field(min_length=1, max_length=120)
    # Compatibilidad: se aceptan pero se IGNORAN. El titular sale de
    # la cuenta en servidor y la finalización se valida contra
    # `curso_progreso`, nunca contra datos del cliente.
    holder_name: str = Field(default="", max_length=120)
    lesson_ids: list[str] | None = None
    confirmed: bool = False
    # La vista previa de administrador jamás emite: si el cliente la
    # marca, el servidor rechaza sin crear registro.
    preview: bool = False


class CertificadoOut(BaseModel):
    public_id: str
    holder_name: str
    course_slug: str
    course_title: str
    status: str
    issued_at: str
    verify_path: str


class VerificacionOut(BaseModel):
    found: bool
    valid: bool = False
    public_id: str = ""
    holder_name: str = ""
    course_title: str = ""
    issued_at: str = ""
    status: str = ""


class CertificadoAdminOut(CertificadoOut):
    user_id: int
    username: str
    revoked_at: str | None = None


def _out(row: CertificateRecord) -> CertificadoOut:
    return CertificadoOut(
        public_id=row.public_id,
        holder_name=row.holder_name,
        course_slug=row.course_slug,
        course_title=row.course_title,
        status=row.status,
        issued_at=row.issued_at.isoformat() if row.issued_at else "",
        verify_path=f"/verificar/{row.public_id}",
    )


@router.post("/emitir", response_model=CertificadoOut)
def emitir_certificado(
    payload: EmitirIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Emite (o devuelve) el certificado verificable del usuario.

    Solo sesión registrada real: sin token 401 y como invitado 403,
    el mismo contrato que el resto de la plataforma. La vista previa
    admin (preview=true) se rechaza sin crear registro.
    """
    if payload.preview:
        raise HTTPException(
            status_code=422,
            detail="La vista previa de administrador no emite certificados",
        )
    # Titular desde la cuenta en servidor, nunca texto libre del cliente.
    nombre = (user.display_name or "").strip() or user.username
    titulo = _validar_finalizacion(db, user, payload.course_slug, payload)

    vigente = (
        db.query(CertificateRecord)
        .filter(
            CertificateRecord.user_id == user.id,
            CertificateRecord.course_slug == payload.course_slug,
            CertificateRecord.status == "vigente",
        )
        .order_by(CertificateRecord.issued_at.desc())
        .first()
    )
    if vigente is not None:
        return _out(vigente)

    ahora = dt.datetime.now(dt.timezone.utc)
    row = CertificateRecord(
        public_id=_nuevo_public_id(db, ahora.year),
        user_id=user.id,
        holder_name=nombre,
        course_slug=payload.course_slug,
        course_title=titulo,
        status="vigente",
        issued_at=ahora,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    logger.info("Certificado emitido %s para usuario %s", row.public_id, user.id)
    return _out(row)


@router.get("/verificar/{public_id}", response_model=VerificacionOut)
def verificar_certificado(public_id: str, db: Session = Depends(get_db)):
    """Verificación pública por ID: sin sesión, sin datos privados.

    Devuelve found=false (200) cuando el ID no existe o no tiene el
    formato de la plataforma, para que la página pública responda sin
    filtrar si un ID parecido existe.
    """
    pid = public_id.strip().upper()
    if not _ID_RE.match(pid):
        return VerificacionOut(found=False)
    row = (
        db.query(CertificateRecord)
        .filter(CertificateRecord.public_id == pid)
        .first()
    )
    if row is None:
        return VerificacionOut(found=False)
    return VerificacionOut(
        found=True,
        valid=row.status == "vigente",
        public_id=row.public_id,
        holder_name=row.holder_name,
        course_title=row.course_title,
        issued_at=row.issued_at.isoformat() if row.issued_at else "",
        status=row.status,
    )


@router.get("/mios", response_model=list[CertificadoOut])
def mis_certificados(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    rows = (
        db.query(CertificateRecord)
        .filter(CertificateRecord.user_id == user.id)
        .order_by(CertificateRecord.issued_at.desc())
        .all()
    )
    return [_out(r) for r in rows]


@router.get("", response_model=list[CertificadoAdminOut])
def listar_certificados(
    admin: User = Depends(require_admin), db: Session = Depends(get_db)
):
    rows = (
        db.query(CertificateRecord, User.username)
        .join(User, User.id == CertificateRecord.user_id)
        .order_by(CertificateRecord.issued_at.desc())
        .all()
    )
    salida: list[CertificadoAdminOut] = []
    for row, username in rows:
        base = _out(row)
        salida.append(
            CertificadoAdminOut(
                **base.model_dump(),
                user_id=row.user_id,
                username=username,
                revoked_at=row.revoked_at.isoformat() if row.revoked_at else None,
            )
        )
    return salida


@router.post("/{public_id}/revocar", response_model=CertificadoAdminOut)
def revocar_certificado(
    public_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = (
        db.query(CertificateRecord)
        .filter(CertificateRecord.public_id == public_id.strip().upper())
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Certificado no encontrado")
    if row.status != "revocado":
        row.status = "revocado"
        row.revoked_at = dt.datetime.now(dt.timezone.utc)
        row.revoked_by = admin.id
        db.commit()
        db.refresh(row)
        logger.info("Certificado %s revocado por admin %s", row.public_id, admin.id)
    titular = db.get(User, row.user_id)
    base = _out(row)
    return CertificadoAdminOut(
        **base.model_dump(),
        user_id=row.user_id,
        username=titular.username if titular else "",
        revoked_at=row.revoked_at.isoformat() if row.revoked_at else None,
    )
