// Asesoría de Deudas (2026-12-21, orden de Rubén): calculadora
// educativa gratuita, imán de registro como Empresa/Grants USA.
// Módulo PURO (sin React): lo consumen AsesoriaDeudasPanel y el test
// lib/asesoriaDeudas.test.ts. El backend replica la misma matemática
// (backend/app/api/asesoria_deudas.py) para generar el PDF del plan
// con sesión sin confiar en totales del cliente.
//
// Supuestos declarados en la UI y en el PDF:
// - Interés mensual = saldo × APR / 1200, aplicado antes del pago.
// - El pago mínimo es FIJO (el que declaras hoy). En la vida real el
//   emisor suele bajar el mínimo conforme baja el saldo: si pagas
//   menos cada mes, tardarás más que esta estimación.
// - «Solo mínimos»: cada deuda recibe solo su mínimo; cuando una se
//   liquida, ese dinero NO se reasigna a las demás.
// - Avalancha / bola de nieve: el presupuesto mensual es la suma de
//   mínimos + el pago extra configurado, y se mantiene fijo hasta
//   salir de deudas; al liquidar una deuda, su mínimo se reasigna a
//   la siguiente en el orden de ataque.
// - Estimaciones educativas: no prometen resultados ni ahorro
//   garantizado; no somos asesores financieros licenciados.

export interface DeudaInput {
  id: string;
  nombre: string;
  saldo: number;
  /** APR anual en porcentaje (p. ej. 24.99). */
  apr: number;
  pagoMinimo: number;
}

export type EstrategiaDeuda = "minimos" | "avalancha" | "bolaNieve";
export type SemaforoDeuda = "saludable" | "riesgo" | "critico" | "sinDatos";

export interface ResumenDeudas {
  totalDeuda: number;
  sumaMinimos: number;
  ingreso: number;
  vivienda: number;
  /** Ingreso menos vivienda: lo que queda antes de pagar deudas. */
  disponible: number;
  /** Mínimos como % del disponible tras vivienda (null sin datos). */
  pctDisponible: number | null;
  /** Mínimos como % del ingreso total (null sin ingreso). */
  pctIngreso: number | null;
  /** Disponible menos mínimos: lo que queda para todo lo demás. */
  quedaTrasMinimos: number;
  semaforo: SemaforoDeuda;
}

export interface OrdenAtaqueItem {
  id: string;
  nombre: string;
  /** Mes (1 = primer pago) en que la deuda queda liquidada. */
  mesLiquidacion: number | null;
}

export interface EscenarioDeuda {
  estrategia: EstrategiaDeuda;
  /** Meses hasta quedar libre de deuda; null si no termina en el tope. */
  meses: number | null;
  interesTotal: number;
  /** Fecha estimada libre de deuda (ISO yyyy-mm-dd) o null. */
  fechaLibre: string | null;
  ordenAtaque: OrdenAtaqueItem[];
  /** Deudas cuyo mínimo no cubre ni el interés del primer mes. */
  crecen: string[];
}

/** Tope de simulación: 50 años. Más allá se declara «no termina». */
export const MAX_MESES = 600;

const round2 = (n: number) => Math.round(n * 100) / 100;

function numeroValido(n: number): boolean {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

/** Deudas utilizables: saldo > 0 y números válidos. */
export function deudasValidas(deudas: DeudaInput[]): DeudaInput[] {
  return deudas.filter(
    (d) =>
      numeroValido(d.saldo) &&
      d.saldo > 0 &&
      numeroValido(d.apr) &&
      numeroValido(d.pagoMinimo),
  );
}

/** Semáforo honesto: mínimos > 30 % del disponible = riesgo;
 * > 50 % = crítico. Sin disponible positivo no hay semáforo sano. */
export function semaforoDeudas(
  sumaMinimos: number,
  disponible: number,
): SemaforoDeuda {
  if (!numeroValido(sumaMinimos) || !Number.isFinite(disponible)) {
    return "sinDatos";
  }
  if (sumaMinimos <= 0) return "saludable";
  if (disponible <= 0) return "critico";
  const pct = (sumaMinimos / disponible) * 100;
  if (pct > 50) return "critico";
  if (pct > 30) return "riesgo";
  return "saludable";
}

export function resumenDeudas(
  deudas: DeudaInput[],
  ingreso: number,
  vivienda: number,
): ResumenDeudas {
  const validas = deudasValidas(deudas);
  const totalDeuda = round2(validas.reduce((s, d) => s + d.saldo, 0));
  const sumaMinimos = round2(validas.reduce((s, d) => s + d.pagoMinimo, 0));
  const ingresoOk = numeroValido(ingreso) ? ingreso : 0;
  const viviendaOk = numeroValido(vivienda) ? vivienda : 0;
  const disponible = round2(ingresoOk - viviendaOk);
  return {
    totalDeuda,
    sumaMinimos,
    ingreso: ingresoOk,
    vivienda: viviendaOk,
    disponible,
    pctDisponible:
      disponible > 0 ? round2((sumaMinimos / disponible) * 100) : null,
    pctIngreso:
      ingresoOk > 0 ? round2((sumaMinimos / ingresoOk) * 100) : null,
    quedaTrasMinimos: round2(disponible - sumaMinimos),
    semaforo:
      ingresoOk > 0 ? semaforoDeudas(sumaMinimos, disponible) : "sinDatos",
  };
}

function fechaMasMeses(desde: Date, meses: number): string {
  const f = new Date(desde.getFullYear(), desde.getMonth() + meses, 1);
  const mm = String(f.getMonth() + 1).padStart(2, "0");
  return `${f.getFullYear()}-${mm}-01`;
}

/** Simula un escenario mes a mes. `desde` fija la fecha libre de
 * deuda (el primer pago cae el mes siguiente a `desde`). */
export function simularEscenario(
  deudas: DeudaInput[],
  extra: number,
  estrategia: EstrategiaDeuda,
  desde: Date = new Date(),
): EscenarioDeuda {
  const validas = deudasValidas(deudas);
  const extraOk = numeroValido(extra) ? extra : 0;
  const estado = validas.map((d) => ({ ...d, saldoActual: d.saldo }));
  const crecen = validas
    .filter((d) => d.pagoMinimo <= (d.saldo * d.apr) / 1200 && d.apr > 0)
    .map((d) => d.id);
  const presupuesto =
    validas.reduce((s, d) => s + d.pagoMinimo, 0) + extraOk;
  const liquidacion = new Map<string, number>();
  let interesTotal = 0;
  let meses: number | null = null;

  if (estado.length === 0) {
    return {
      estrategia,
      meses: 0,
      interesTotal: 0,
      fechaLibre: fechaMasMeses(desde, 0),
      ordenAtaque: [],
      crecen: [],
    };
  }

  for (let mes = 1; mes <= MAX_MESES; mes++) {
    for (const d of estado) {
      if (d.saldoActual > 0) {
        const interes = (d.saldoActual * d.apr) / 1200;
        d.saldoActual += interes;
        interesTotal += interes;
      }
    }
    const pagar = (d: (typeof estado)[number], monto: number) => {
      const pago = Math.min(monto, d.saldoActual);
      d.saldoActual -= pago;
      if (d.saldoActual <= 0.005 && !liquidacion.has(d.id)) {
        d.saldoActual = 0;
        liquidacion.set(d.id, mes);
      }
      return pago;
    };
    if (estrategia === "minimos") {
      for (const d of estado) {
        if (d.saldoActual > 0) pagar(d, d.pagoMinimo);
      }
    } else {
      let restante = presupuesto;
      for (const d of estado) {
        if (d.saldoActual > 0 && restante > 0) {
          restante -= pagar(d, Math.min(d.pagoMinimo, restante));
        }
      }
      const orden = estado
        .filter((d) => d.saldoActual > 0)
        .sort((a, b) =>
          estrategia === "avalancha"
            ? b.apr - a.apr || a.saldoActual - b.saldoActual
            : a.saldoActual - b.saldoActual || b.apr - a.apr,
        );
      for (const d of orden) {
        if (restante <= 0) break;
        restante -= pagar(d, restante);
      }
    }
    if (estado.every((d) => d.saldoActual <= 0)) {
      meses = mes;
      break;
    }
  }

  const ordenAtaque: OrdenAtaqueItem[] = validas
    .map((d) => ({
      id: d.id,
      nombre: d.nombre,
      mesLiquidacion: liquidacion.get(d.id) ?? null,
    }))
    .sort((a, b) => {
      if (a.mesLiquidacion === null) return 1;
      if (b.mesLiquidacion === null) return -1;
      return a.mesLiquidacion - b.mesLiquidacion;
    });

  return {
    estrategia,
    meses,
    interesTotal: round2(interesTotal),
    fechaLibre: meses === null ? null : fechaMasMeses(desde, meses),
    ordenAtaque,
    crecen,
  };
}

export function simularTresEscenarios(
  deudas: DeudaInput[],
  extra: number,
  desde: Date = new Date(),
): Record<EstrategiaDeuda, EscenarioDeuda> {
  return {
    minimos: simularEscenario(deudas, 0, "minimos", desde),
    avalancha: simularEscenario(deudas, extra, "avalancha", desde),
    bolaNieve: simularEscenario(deudas, extra, "bolaNieve", desde),
  };
}

// ---------------------------------------------------------- ejemplo --
// Caso ejemplo genérico precargado (orden de Rubén 2026-12-21): 6
// tarjetas ($37,000; la de $10,000 es una Mastercard genérica) + un
// préstamo personal de ejemplo ($4,000, pago ~$300/mes) = $41,000.
// Ingreso $2,167/mes, vivienda $500/mes. APR y mínimos típicos
// declarados en la UI. Sin nombre de persona real: no identifica a
// nadie; es un ejemplo editable.
export const EJEMPLO_INGRESO = 2167;
export const EJEMPLO_VIVIENDA = 500;
export const EJEMPLO_EXTRA = 100;

export const EJEMPLO_DEUDAS: DeudaInput[] = [
  { id: "ej1", nombre: "Tarjeta 1", saldo: 5000, apr: 22.99, pagoMinimo: 125 },
  { id: "ej2", nombre: "Tarjeta 2", saldo: 3000, apr: 26.99, pagoMinimo: 75 },
  { id: "ej3", nombre: "Mastercard", saldo: 10000, apr: 18.99, pagoMinimo: 250 },
  { id: "ej4", nombre: "Tarjeta 4", saldo: 7000, apr: 24.99, pagoMinimo: 175 },
  { id: "ej5", nombre: "Tarjeta 5", saldo: 5000, apr: 21.99, pagoMinimo: 125 },
  { id: "ej6", nombre: "Tarjeta 6", saldo: 7000, apr: 29.99, pagoMinimo: 175 },
  { id: "ej7", nombre: "Préstamo personal", saldo: 4000, apr: 11.99, pagoMinimo: 300 },
];

/** Secciones de la guía educativa (claves i18n bajo t.asesoriaDeudas). */
export const GUIA_DEUDAS: { id: string; titleKey: string; bodyKeys: string[] }[] = [
  { id: "hardship", titleKey: "guiaHardshipTitle", bodyKeys: ["guiaHardshipBody", "guiaHardshipGuion"] },
  { id: "dmp", titleKey: "guiaDmpTitle", bodyKeys: ["guiaDmpBody"] },
  { id: "consolidacion", titleKey: "guiaConsolidacionTitle", bodyKeys: ["guiaConsolidacionBody"] },
  { id: "estafa", titleKey: "guiaEstafaTitle", bodyKeys: ["guiaEstafaBody"] },
  { id: "noHacer", titleKey: "guiaNoHacerTitle", bodyKeys: ["guiaNoHacerBody"] },
];
