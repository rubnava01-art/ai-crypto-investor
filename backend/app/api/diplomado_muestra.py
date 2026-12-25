"""Muestra gratuita del Módulo 1 del Diplomado de IA (2026-12-21,
orden de Rubén): prospectos prueban el primer módulo con un código
especial antes de comprar.

El código se valida SOLO en servidor (comparación en tiempo
constante), nunca en cliente. Es configurable por la variable de
entorno MUESTRA_DIPLOMADO_CODIGO; sin la variable se usa el valor
por defecto documentado para Rubén (MUESTRA2026), que puede cambiar
en Render cuando quiera sin tocar código. Requisito de arranque:
ninguno obligatorio (variable opcional).

Alcance honesto: el código desbloquea únicamente el Módulo 1
(Fundamentos, 4 lecciones). No da acceso a los módulos 2–6, ni a
certificado, ni a PDFs de pago, ni a ninguna función admin. El
certificado sigue exigiendo completar el Diplomado completo con
acceso real (ver certificados.py).

Anti fuerza bruta: máximo 5 códigos inválidos por IP cada 10
minutos; después 429 con Retry-After. Un código válido no consume
presupuesto. Sin tabla nueva ni migración: el desbloqueo no se
guarda, solo se responde al momento.
"""

from __future__ import annotations

import hmac
import os

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.core.rate_limit import RateLimiter, too_many_requests

router = APIRouter(prefix="/api/diplomado/muestra", tags=["diplomado-muestra"])

CODIGO_ENV = "MUESTRA_DIPLOMADO_CODIGO"
CODIGO_DEFECTO = "MUESTRA2026"
# Alias público (2026-12-24, orden de Rubén): la entrevista en
# richardtaty.com/ruben-navarrete publica MUESTRAS2026 (con S);
# se acepta como alias del mismo desbloqueo de solo Módulo 1.
CODIGOS_ALIAS = ("MUESTRAS2026",)

# Espejo del Módulo 1 de frontend/lib/diplomado.ts (fundamentos).
MODULO_MUESTRA_ID = "fundamentos"
LECCIONES_MUESTRA = ["f1-que-es-ia", "f2-historia", "f3-mapa", "f4-datos"]
TOTAL_MODULOS = 6

muestra_limiter = RateLimiter(max_requests=5, window_seconds=600)


class DesbloquearIn(BaseModel):
    codigo: str = Field(default="", max_length=64)


def codigo_vigente() -> str:
    """Código especial vigente: variable de entorno o defecto."""
    valor = (os.environ.get(CODIGO_ENV) or "").strip()
    return valor or CODIGO_DEFECTO


def _normalizar(codigo: str) -> str:
    return (codigo or "").strip().upper()


def codigo_valido(codigo: str) -> bool:
    candidato = _normalizar(codigo)
    valido = hmac.compare_digest(candidato, _normalizar(codigo_vigente()))
    for alias in CODIGOS_ALIAS:
        valido = hmac.compare_digest(candidato, alias) or valido
    return valido


@router.post("/desbloquear")
def desbloquear(payload: DesbloquearIn, request: Request):
    ip = request.client.host if request.client else "desconocida"
    if not muestra_limiter.peek(ip):
        raise too_many_requests(
            "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
            retry_after_s=600,
        )
    if not codigo_valido(payload.codigo):
        muestra_limiter.record(ip)
        raise HTTPException(status_code=403, detail="Código no válido")
    return {
        "desbloqueado": True,
        "modulo": {
            "id": MODULO_MUESTRA_ID,
            "numero": 1,
            "total_modulos": TOTAL_MODULOS,
            "lecciones": LECCIONES_MUESTRA,
        },
        "certificado": False,
        "modulos_restantes": TOTAL_MODULOS - 1,
    }
