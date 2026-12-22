"""Progreso de cursos en servidor (2026-12-22, arreglo Nukitch).

Antes la emisión del certificado verificable confiaba en los
`lesson_ids` / la bandera `confirmed` que enviaba el cliente:
cualquier cuenta podía auto-emitirse un certificado a cualquier
nombre. Ahora el progreso vive en `curso_progreso` y la emisión
valida contra el servidor.

- POST /api/progreso/marcar: marca/desmarca una lección (autenticado).
- POST /api/progreso/sincronizar: migración suave — el frontend sube
  una vez el progreso que el alumno ya tenía en su navegador.
- GET /api/progreso/{course_slug}: lecciones completadas en servidor.

Solo cursos certificables con lecciones conocidas: diplomado-ia
(24 lecciones espejo de frontend/lib/diplomado.ts) y academia:<slug>
(única lección "finalizado": el contenido de Academia vive fuera de
la plataforma; la fila registra la atestación con fecha en servidor).
La muestra gratuita no usa estos endpoints: no da progreso.
"""

from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.certificados import DIPLOMADO_LECCIONES
from app.core.security import get_current_user
from app.database import get_db
from app.models.tables import Course, CourseProgress, User

router = APIRouter(prefix="/api/progreso", tags=["progreso"])

ACADEMIA_LECCION_FINAL = "finalizado"


def _lecciones_validas(db: Session, course_slug: str) -> frozenset[str]:
    if course_slug == "diplomado-ia":
        return DIPLOMADO_LECCIONES
    if course_slug.startswith("academia:"):
        slug = course_slug.removeprefix("academia:")
        if db.query(Course).filter(Course.slug == slug).first() is None:
            raise HTTPException(status_code=404, detail="Curso no encontrado")
        return frozenset({ACADEMIA_LECCION_FINAL})
    raise HTTPException(status_code=422, detail="Curso sin progreso en servidor")


def _marcar(
    db: Session, user: User, course_slug: str, lesson_id: str, completed: bool
) -> None:
    fila = (
        db.query(CourseProgress)
        .filter(
            CourseProgress.user_id == user.id,
            CourseProgress.course_slug == course_slug,
            CourseProgress.lesson_id == lesson_id,
        )
        .first()
    )
    ahora = dt.datetime.now(dt.timezone.utc)
    if fila is None:
        fila = CourseProgress(
            user_id=user.id,
            course_slug=course_slug,
            lesson_id=lesson_id,
            completed=completed,
            completed_at=ahora if completed else None,
        )
        db.add(fila)
    else:
        fila.completed = completed
        fila.completed_at = ahora if completed else None
        fila.updated_at = ahora


def _completadas(db: Session, user: User, course_slug: str) -> list[str]:
    filas = (
        db.query(CourseProgress.lesson_id)
        .filter(
            CourseProgress.user_id == user.id,
            CourseProgress.course_slug == course_slug,
            CourseProgress.completed.is_(True),
        )
        .all()
    )
    return sorted(r[0] for r in filas)


class MarcarIn(BaseModel):
    course_slug: str = Field(min_length=1, max_length=120)
    lesson_id: str = Field(min_length=1, max_length=80)
    completed: bool = True


class SincronizarIn(BaseModel):
    course_slug: str = Field(min_length=1, max_length=120)
    lesson_ids: list[str] = Field(default_factory=list, max_length=64)


class ProgresoOut(BaseModel):
    course_slug: str
    lesson_ids: list[str]
    total: int


@router.post("/marcar", response_model=ProgresoOut)
def marcar_progreso(
    payload: MarcarIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validas = _lecciones_validas(db, payload.course_slug)
    if payload.lesson_id not in validas:
        raise HTTPException(status_code=422, detail="Lección no válida para el curso")
    _marcar(db, user, payload.course_slug, payload.lesson_id, payload.completed)
    db.commit()
    return ProgresoOut(
        course_slug=payload.course_slug,
        lesson_ids=_completadas(db, user, payload.course_slug),
        total=len(validas),
    )


@router.post("/sincronizar", response_model=ProgresoOut)
def sincronizar_progreso(
    payload: SincronizarIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Migración suave: sube el progreso local previo del navegador.

    Solo acepta lecciones reales del curso; las desconocidas se
    ignoran. Nunca desmarca: sincronizar solo suma progreso.
    """
    validas = _lecciones_validas(db, payload.course_slug)
    for lesson_id in payload.lesson_ids:
        if lesson_id in validas:
            _marcar(db, user, payload.course_slug, lesson_id, True)
    db.commit()
    return ProgresoOut(
        course_slug=payload.course_slug,
        lesson_ids=_completadas(db, user, payload.course_slug),
        total=len(validas),
    )


@router.get("/{course_slug}", response_model=ProgresoOut)
def leer_progreso(
    course_slug: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validas = _lecciones_validas(db, course_slug)
    return ProgresoOut(
        course_slug=course_slug,
        lesson_ids=_completadas(db, user, course_slug),
        total=len(validas),
    )
