"""Asesoría de Deudas (2026-12-21): PDF del plan, solo con sesión.

Imán de registro como Empresa/Grants USA: la calculadora y la guía
son públicas en /herramientas/asesoria-deudas, pero el PDF del plan
exige sesión registrada (sin token 401, invitado 403, mismo contrato
que los PDFs de Academia). El servidor RECALCULA el plan desde las
deudas enviadas — nunca confía en totales del cliente — con la misma
matemática pura del frontend (lib/asesoriaDeudas.ts):

- Interés mensual = saldo × APR / 1200, antes del pago.
- Mínimo fijo declarado; «solo mínimos» no reasigna al liquidar.
- Avalancha/bola de nieve: presupuesto fijo mínimos + extra, con
  reasignación del mínimo de cada deuda liquidada.
- Semáforo: mínimos > 30 % de lo que queda tras vivienda = riesgo;
  > 50 % = crítico.

Sin tabla nueva, sin migración y sin variables de entorno: el plan
no se guarda, solo se genera el PDF al momento. Estimaciones
educativas, sin promesas; no somos asesores financieros licenciados
(consejería NFCC gratuita: nfcc.org).
"""

from __future__ import annotations

import datetime as dt
import math
import textwrap

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator

from app.core.security import get_current_user
from app.models.tables import User

router = APIRouter(prefix="/api/asesoria-deudas", tags=["asesoria-deudas"])

MAX_MESES = 600
MAX_DEUDAS = 50


class DeudaIn(BaseModel):
    nombre: str = Field(default="Deuda", max_length=80)
    saldo: float = Field(ge=0, le=10_000_000)
    apr: float = Field(ge=0, le=100)
    pagoMinimo: float = Field(ge=0, le=1_000_000)

    @field_validator("nombre")
    @classmethod
    def _nombre_limpio(cls, v: str) -> str:
        v = (v or "").strip()
        return v or "Deuda"


class PlanDeudasIn(BaseModel):
    deudas: list[DeudaIn] = Field(min_length=1, max_length=MAX_DEUDAS)
    ingreso: float = Field(ge=0, le=10_000_000)
    vivienda: float = Field(ge=0, le=10_000_000)
    extra: float = Field(default=0, ge=0, le=1_000_000)
    lang: str = Field(default="es", max_length=5)


def _validas(deudas: list[DeudaIn]) -> list[DeudaIn]:
    return [d for d in deudas if d.saldo > 0 and math.isfinite(d.saldo)]


def semaforo(suma_minimos: float, disponible: float) -> str:
    """saludable | riesgo (>30 %) | critico (>50 % o sin disponible)."""
    if suma_minimos <= 0:
        return "saludable"
    if disponible <= 0:
        return "critico"
    pct = suma_minimos / disponible * 100
    if pct > 50:
        return "critico"
    if pct > 30:
        return "riesgo"
    return "saludable"


def simular(deudas: list[DeudaIn], extra: float, estrategia: str) -> dict:
    """Réplica de simularEscenario (frontend). Devuelve meses (None si
    no termina en MAX_MESES), interés total y orden de ataque."""
    validas = _validas(deudas)
    estado = [
        {"nombre": d.nombre, "saldo": d.saldo, "apr": d.apr,
         "minimo": d.pagoMinimo}
        for d in validas
    ]
    presupuesto = sum(d.pagoMinimo for d in validas) + max(extra, 0)
    liquidacion: dict[int, int] = {}
    interes_total = 0.0
    meses: int | None = None
    if not estado:
        return {"meses": 0, "interes": 0.0, "orden": []}
    for mes in range(1, MAX_MESES + 1):
        for d in estado:
            if d["saldo"] > 0:
                interes = d["saldo"] * d["apr"] / 1200
                d["saldo"] += interes
                interes_total += interes

        def pagar(idx: int, monto: float) -> float:
            d = estado[idx]
            pago = min(monto, d["saldo"])
            d["saldo"] -= pago
            if d["saldo"] <= 0.005 and idx not in liquidacion:
                d["saldo"] = 0
                liquidacion[idx] = mes
            return pago

        if estrategia == "minimos":
            for i, d in enumerate(estado):
                if d["saldo"] > 0:
                    pagar(i, d["minimo"])
        else:
            restante = presupuesto
            for i, d in enumerate(estado):
                if d["saldo"] > 0 and restante > 0:
                    restante -= pagar(i, min(d["minimo"], restante))
            vivos = [i for i, d in enumerate(estado) if d["saldo"] > 0]
            if estrategia == "avalancha":
                vivos.sort(key=lambda i: (-estado[i]["apr"], estado[i]["saldo"]))
            else:
                vivos.sort(key=lambda i: (estado[i]["saldo"], -estado[i]["apr"]))
            for i in vivos:
                if restante <= 0:
                    break
                restante -= pagar(i, restante)
        if all(d["saldo"] <= 0 for d in estado):
            meses = mes
            break
    orden = sorted(
        (
            {"nombre": d.nombre, "mes": liquidacion.get(i)}
            for i, d in enumerate(validas)
        ),
        key=lambda x: (x["mes"] is None, x["mes"] or 0),
    )
    return {"meses": meses, "interes": round(interes_total, 2), "orden": orden}


def resumen_plan(payload: PlanDeudasIn) -> dict:
    validas = _validas(payload.deudas)
    total = round(sum(d.saldo for d in validas), 2)
    minimos = round(sum(d.pagoMinimo for d in validas), 2)
    disponible = round(payload.ingreso - payload.vivienda, 2)
    return {
        "total": total,
        "minimos": minimos,
        "disponible": disponible,
        "pct_disponible": (
            round(minimos / disponible * 100, 2) if disponible > 0 else None
        ),
        "queda": round(disponible - minimos, 2),
        "semaforo": semaforo(minimos, disponible),
        "escenarios": {
            "minimos": simular(payload.deudas, 0, "minimos"),
            "avalancha": simular(payload.deudas, payload.extra, "avalancha"),
            "bolaNieve": simular(payload.deudas, payload.extra, "bolaNieve"),
        },
    }


# ------------------------------------------------------------------ PDF --
# PDF mínimo generado a mano (sin dependencia nueva): texto WinAnsi,
# Helvetica, paginado. Solo líneas de texto: suficiente para un plan
# imprimible y sin binarios en el repo.

def _pdf_escape(texto: str) -> str:
    return (
        texto.replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
    )


def construir_pdf(lineas: list[str]) -> bytes:
    por_pagina = 46
    paginas = [
        lineas[i : i + por_pagina] for i in range(0, max(len(lineas), 1), por_pagina)
    ]
    objetos: list[bytes] = []

    def objeto(cuerpo: bytes) -> int:
        objetos.append(cuerpo)
        return len(objetos)

    # 1: catálogo, 2: páginas, 3: fuente; luego página+contenido.
    objeto(b"<< /Type /Catalog /Pages 2 0 R >>")
    objeto(b"")  # páginas, se rellena al final
    objeto(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica "
           b"/Encoding /WinAnsiEncoding >>")
    hijos = []
    for pagina in paginas:
        comandos = ["BT /F1 11 Tf 48 744 Td 15 TL"]
        for linea in pagina:
            comandos.append(f"({_pdf_escape(linea)}) Tj T*")
        comandos.append("ET")
        flujo = "\n".join(comandos).encode("cp1252", "replace")
        contenido_id = objeto(
            b"<< /Length " + str(len(flujo)).encode() + b" >>\nstream\n"
            + flujo + b"\nendstream"
        )
        pagina_id = objeto(
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 3 0 R >> >> /Contents "
            + str(contenido_id).encode() + b" 0 R >>"
        )
        hijos.append(pagina_id)
    objetos[1] = (
        b"<< /Type /Pages /Count " + str(len(hijos)).encode() + b" /Kids ["
        + b" ".join(str(h).encode() + b" 0 R" for h in hijos) + b"] >>"
    )

    salida = bytearray(b"%PDF-1.4\n")
    offsets = []
    for i, cuerpo in enumerate(objetos, start=1):
        offsets.append(len(salida))
        salida += f"{i} 0 obj\n".encode() + cuerpo + b"\nendobj\n"
    xref = len(salida)
    salida += f"xref\n0 {len(objetos) + 1}\n".encode()
    salida += b"0000000000 65535 f \n"
    for off in offsets:
        salida += f"{off:010d} 00000 n \n".encode()
    salida += (
        f"trailer\n<< /Size {len(objetos) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref}\n%%EOF\n"
    ).encode()
    return bytes(salida)


def _usd(n: float) -> str:
    return f"${n:,.2f}"


def lineas_plan(payload: PlanDeudasIn, hoy: dt.date | None = None) -> list[str]:
    hoy = hoy or dt.date.today()
    en = payload.lang.lower().startswith("en")
    r = resumen_plan(payload)
    validas = _validas(payload.deudas)
    L: list[str] = []
    add = L.append
    wrap = lambda texto: L.extend(textwrap.wrap(texto, width=92) or [""])

    add("Grow Business Platform — " + ("Debt Help plan" if en else "Plan de Asesoría de Deudas"))
    add(("Generated" if en else "Generado") + f": {hoy.isoformat()}")
    add("")
    wrap(
        "Educational estimates from your numbers: no promised results or "
        "guaranteed savings. We are not licensed financial advisors. Free "
        "nonprofit NFCC counseling: nfcc.org or 1-800-388-2227."
        if en else
        "Estimaciones educativas con tus números: sin promesas de resultados "
        "ni ahorro garantizado. No somos asesores financieros licenciados. "
        "Consejería gratuita sin fines de lucro NFCC: nfcc.org o 1-800-388-2227."
    )
    add("")
    add("YOUR PICTURE TODAY" if en else "TU FOTO HOY")
    add(f"- {'Total debt' if en else 'Deuda total'}: {_usd(r['total'])}")
    add(f"- {'Sum of minimums' if en else 'Suma de mínimos'}: {_usd(r['minimos'])}/"
        + ("month" if en else "mes"))
    add(f"- {'Income' if en else 'Ingreso'}: {_usd(payload.ingreso)}  "
        f"{'Housing' if en else 'Vivienda'}: {_usd(payload.vivienda)}  "
        f"{'Left after housing' if en else 'Queda tras vivienda'}: "
        f"{_usd(r['disponible'])}")
    if r["pct_disponible"] is not None:
        add(f"- {'Minimums as % of what is left after housing' if en else 'Mínimos como % de lo que queda tras vivienda'}: "
            f"{r['pct_disponible']:.1f}%")
    sem = {
        "saludable": "Manageable zone (30% or less)." if en else "Zona manejable (30% o menos).",
        "riesgo": "Risk zone (over 30%)." if en else "Zona de riesgo (más del 30%).",
        "critico": "Critical zone (over 50%): call your issuers and NFCC first."
                   if en else
                   "Zona crítica (más del 50%): llama primero a tus emisores y a la NFCC.",
    }[r["semaforo"]]
    add(f"- {'Traffic light' if en else 'Semáforo'}: {sem}")
    add(f"- {'Left after housing and minimums' if en else 'Queda tras vivienda y mínimos'}: "
        f"{_usd(r['queda'])}")
    add("")
    add("YOUR DEBTS" if en else "TUS DEUDAS")
    for d in validas:
        add(f"- {d.nombre}: {_usd(d.saldo)}  APR {d.apr:.2f}%  "
            f"{'minimum' if en else 'mínimo'} {_usd(d.pagoMinimo)}/"
            + ("month" if en else "mes"))
    add("")
    add("THREE PATHS (ESTIMATED)" if en else "TRES CAMINOS (ESTIMADO)")
    wrap(
        "Assumptions: your declared minimum stays fixed; avalanche/snowball "
        "keep a fixed monthly budget of minimums + extra and reallocate each "
        "paid-off minimum to the next debt. Minimums only reallocates nothing."
        if en else
        "Supuestos: tu mínimo declarado se mantiene fijo; avalancha/bola de "
        "nieve mantienen un presupuesto mensual fijo de mínimos + extra y "
        "reasignan el mínimo de cada deuda liquidada. Solo mínimos no reasigna."
    )
    nombres = {
        "minimos": "Minimums only" if en else "Solo mínimos",
        "avalancha": "Avalanche (highest APR first)" if en else "Avalancha (APR mayor primero)",
        "bolaNieve": "Snowball (smallest balance first)" if en else "Bola de nieve (saldo menor primero)",
    }
    for clave in ("minimos", "avalancha", "bolaNieve"):
        esc = r["escenarios"][clave]
        if esc["meses"] is None:
            add(f"- {nombres[clave]}: "
                + ("does not finish within 50 years with these payments."
                   if en else "no termina en 50 años con estos pagos."))
        else:
            fecha = hoy + dt.timedelta(days=round(esc["meses"] * 30.44))
            add(f"- {nombres[clave]}: {esc['meses']} "
                + ("months" if en else "meses")
                + f", {'debt-free around' if en else 'libre de deuda hacia'} "
                + f"{fecha.strftime('%Y-%m')}, "
                + ("estimated interest" if en else "interés estimado")
                + f" {_usd(esc['interes'])}")
        orden = ", ".join(
            f"{i + 1}. {o['nombre']}"
            + (f" ({'month' if en else 'mes'} {o['mes']})" if o["mes"] else "")
            for i, o in enumerate(esc["orden"])
        )
        wrap(f"  {'Attack order' if en else 'Orden de ataque'}: {orden}")
    add("")
    add("HONEST GUIDE (SUMMARY)" if en else "GUÍA HONESTA (RESUMEN)")
    guia = [
        ("1. Hardship: call each issuer's hardship department before falling "
         "behind; ask for a temporary APR cut or fixed plan, note names/dates, "
         "and get it in writing. Nothing is guaranteed."
         if en else
         "1. Hardship: llama al departamento de hardship de cada emisor antes "
         "de atrasarte; pide baja temporal de APR o plan fijo, anota nombres y "
         "fechas, y pide todo por escrito. Nada está garantizado."),
        ("2. Nonprofit DMP: an NFCC agency reviews your budget free and can "
         "set one monthly payment with lower APRs. nfcc.org / 1-800-388-2227."
         if en else
         "2. DMP sin fines de lucro: una agencia NFCC revisa tu presupuesto "
         "gratis y puede armar un solo pago mensual con APR menores. "
         "nfcc.org / 1-800-388-2227."),
        ("3. Consolidation only if the new APR is clearly lower, the term does "
         "not stretch for years, and you stop using the freed cards."
         if en else
         "3. Consolidación solo si la APR nueva es claramente menor, el plazo "
         "no se alarga años y dejas de usar las tarjetas liberadas."),
        ("4. Settlement scams promise a fixed % erased, tell you to stop "
         "paying issuers, and charge upfront. Walk away."
         if en else
         "4. Las estafas de settlement prometen borrar un % fijo, te piden "
         "dejar de pagar a los emisores y cobran por adelantado. Aléjate."),
        ("5. Do not pay only minimums if you can add extra, and do not pay one "
         "card with another: moving debt is not getting out of debt."
         if en else
         "5. No pagues solo mínimos pudiendo sumar extra, y no pagues una "
         "tarjeta con otra: mover deuda no es salir de deuda."),
    ]
    for texto in guia:
        wrap(texto)
    return L


@router.post("/plan.pdf")
def download_plan_pdf(
    payload: PlanDeudasIn,
    user: User = Depends(get_current_user),
):
    """PDF del plan de deudas — solo con sesión registrada.

    Sin token 401 y como invitado 403, el mismo contrato que los
    PDFs de Academia y de Empresa/Grants USA. El plan no se guarda.
    """
    if not _validas(payload.deudas):
        raise HTTPException(
            status_code=422,
            detail="Agrega al menos una deuda con saldo mayor que cero.",
        )
    pdf = construir_pdf(lineas_plan(payload))
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="asesoria-deudas-plan.pdf"',
            "Cache-Control": "private, no-store",
        },
    )
