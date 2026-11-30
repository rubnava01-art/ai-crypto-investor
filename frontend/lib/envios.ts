// Módulo Envíos — Fase 2, Nivel 1 (2026-11-25): SIMULACIÓN.
// Calculadora comparativa + guía educativa + seguimiento simulado.
// Módulo PURO (sin React, sin fetch, sin storage): lo consumen el
// componente <EnviosPanel /> y el test lib/envios.test.ts.
//
// REGLA DURA: TODAS las cifras son EJEMPLOS del informe de investigación
// (~/workspace/goals/ai-crypto-investor-platform/hidden_files/
// agents-2026-11-25-envios/investigacion.md, foto 25-11-2026). Nada aquí
// es una cotización real ni en vivo: no hay llamadas a APIs de envíos
// ni de tipos de cambio, no hay claves ni cuentas, no se mueve dinero.
// - Tipo de cambio de ejemplo: 17,00 MXN/USD, fijo y etiquetado, el
//   mismo para las tres vías (solo para comparar la estructura; en la
//   realidad cada proveedor aplica su propio tipo con margen).
// - Wise: comisión de ejemplo US$12,07 por transferencia bancaria
//   (foto de su calculadora 11-11-2026 para US$1.000).
// - Remitly: US$1,99 banco / US$3,99 efectivo (foto 24-11-2026).
// - USDC → Bitso → SPEI: coste total estimado ~0,5–1 % (estimación de
//   terceros, 13-10-2026, NO VERIFICADA en tarifa oficial de Bitso).
// - Corredor fijo EE. UU. → México, POR CONFIRMAR por Rubén.
// - Wise no paga en efectivo en México y no envía a Banco Azteca,
//   BanCoppel, Caja Popular, CI Banco, Intercam ni Vector.
// - Bitso paga por SPEI a cuenta bancaria; sin cobro en efectivo.
// - Remitly cubre efectivo en OXXO, Elektra, Coppel, Walmart y
//   Banco Azteca, además de depósito en banco y billetera móvil.

/** Corredor del módulo (fijo en el prototipo, por confirmar). */
export const ENVIOS_CORREDOR = "EE. UU. → México";

/** Tipo de cambio de EJEMPLO (MXN por USD): valor fijo, etiquetado. */
export const ENVIOS_FX_EJEMPLO = 17.0;

/** Importe de ejemplo por defecto (USD). */
export const ENVIOS_MONTO_EJEMPLO = 1000;

/** La simulación acepta importes de US$1 a US$10.000 (límite de la
 * simulación, no del proveedor: cada proveedor tiene sus propios
 * límites y verificación). Las comisiones planas de ejemplo son la foto
 * de cada proveedor para US$1.000 (nov 2026): fuera de ese importe la
 * comisión real varía; por eso el rango se acota a US$10.000. */
export const ENVIOS_MONTO_MIN = 1;
export const ENVIOS_MONTO_MAX = 10000;

/** Comisiones de ejemplo (USD), fotos de noviembre de 2026. */
export const ENVIOS_WISE_COMISION_EJEMPLO = 12.07;
export const ENVIOS_REMITLY_COMISION_BANCO_EJEMPLO = 1.99;
export const ENVIOS_REMITLY_COMISION_EFECTIVO_EJEMPLO = 3.99;
/** Ruta USDC → Bitso → SPEI: coste total estimado (terceros). */
export const ENVIOS_USDC_COSTE_MIN_PCT = 0.005;
export const ENVIOS_USDC_COSTE_MAX_PCT = 0.01;

/** Enlaces salientes: calculadoras/tarifas OFICIALES de los
 * proveedores. Sin IDs de afiliado (no existen todavía). */
export const ENVIOS_ENLACES = {
  wise: "https://wise.com/us/compare?sendAmount=1000&sourceCurrency=USD&targetCurrency=MXN",
  remitly: "https://www.remitly.com/us/en/money-transfer/send-money-to-mexico",
  bitsoFees: "https://bitso.com/fees",
  stellarCaso: "https://stellar.org/case-studies/felix-bitso",
} as const;

export type MetodoCobro = "banco" | "efectivo";
export type BancoDestino =
  | "otro"
  | "banco-azteca"
  | "bancoppel"
  | "caja-popular"
  | "ci-banco"
  | "intercam"
  | "vector";

export type RutaId = "wise" | "remitly" | "usdc-bitso";

/** Motivo por el que una vía no está disponible para la opción elegida
 * (clave corta; el texto visible vive en i18n, sección envios). */
export type RutaNoDisponible =
  | "sin-efectivo"
  | "sin-efectivo-usdc"
  | "banco-excluido";

export interface RutaEnvio {
  id: RutaId;
  disponible: boolean;
  motivoNoDisponible?: RutaNoDisponible;
  /** Comisión de ejemplo en USD (fija). Null en USDC: coste por rango. */
  comisionEjemploUsd: number | null;
  /** Rango de coste de ejemplo en USD (solo USDC). */
  comisionMinEjemploUsd?: number;
  comisionMaxEjemploUsd?: number;
  tipoCambioEjemplo: number;
  /** MXN que recibiría el destinatario (ejemplo). Null si no disponible. */
  recibeMxn: number | null;
  /** Rango de MXN recibidos (solo USDC). */
  recibeMinMxn?: number;
  recibeMaxMxn?: number;
}

/** Bancos a los que Wise NO envía en México (según el informe). */
const WISE_BANCOS_EXCLUIDOS: BancoDestino[] = [
  "banco-azteca",
  "bancoppel",
  "caja-popular",
  "ci-banco",
  "intercam",
  "vector",
];

export function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function montoValido(monto: unknown): monto is number {
  return (
    typeof monto === "number" &&
    Number.isFinite(monto) &&
    monto >= ENVIOS_MONTO_MIN &&
    monto <= ENVIOS_MONTO_MAX
  );
}

/** Calcula las tres vías para un importe y una forma de cobro.
 * Devuelve las vías disponibles primero, ordenadas por MXN recibido
 * (ejemplo) de mayor a menor; las no disponibles van al final. */
export function calcularRutas(
  montoUsd: number,
  metodoCobro: MetodoCobro,
  bancoDestino: BancoDestino = "otro",
): RutaEnvio[] {
  if (!montoValido(montoUsd)) {
    throw new Error(
      `Importe fuera de la simulación: ${montoUsd} (US$${ENVIOS_MONTO_MIN}–US$${ENVIOS_MONTO_MAX})`,
    );
  }
  const fx = ENVIOS_FX_EJEMPLO;
  const wise: RutaEnvio =
    metodoCobro === "efectivo"
      ? {
          id: "wise",
          disponible: false,
          motivoNoDisponible: "sin-efectivo",
          comisionEjemploUsd: ENVIOS_WISE_COMISION_EJEMPLO,
          tipoCambioEjemplo: fx,
          recibeMxn: null,
        }
      : WISE_BANCOS_EXCLUIDOS.includes(bancoDestino)
        ? {
            id: "wise",
            disponible: false,
            motivoNoDisponible: "banco-excluido",
            comisionEjemploUsd: ENVIOS_WISE_COMISION_EJEMPLO,
            tipoCambioEjemplo: fx,
            recibeMxn: null,
          }
        : {
            id: "wise",
            disponible: true,
            comisionEjemploUsd: ENVIOS_WISE_COMISION_EJEMPLO,
            tipoCambioEjemplo: fx,
            recibeMxn: redondear2((montoUsd - ENVIOS_WISE_COMISION_EJEMPLO) * fx),
          };
  const comisionRemitly =
    metodoCobro === "efectivo"
      ? ENVIOS_REMITLY_COMISION_EFECTIVO_EJEMPLO
      : ENVIOS_REMITLY_COMISION_BANCO_EJEMPLO;
  const remitly: RutaEnvio = {
    id: "remitly",
    disponible: true,
    comisionEjemploUsd: comisionRemitly,
    tipoCambioEjemplo: fx,
    recibeMxn: redondear2((montoUsd - comisionRemitly) * fx),
  };
  const costeMin = redondear2(montoUsd * ENVIOS_USDC_COSTE_MIN_PCT);
  const costeMax = redondear2(montoUsd * ENVIOS_USDC_COSTE_MAX_PCT);
  const usdc: RutaEnvio =
    metodoCobro === "efectivo"
      ? {
          id: "usdc-bitso",
          disponible: false,
          motivoNoDisponible: "sin-efectivo-usdc",
          comisionEjemploUsd: null,
          comisionMinEjemploUsd: costeMin,
          comisionMaxEjemploUsd: costeMax,
          tipoCambioEjemplo: fx,
          recibeMxn: null,
        }
      : {
          id: "usdc-bitso",
          disponible: true,
          comisionEjemploUsd: null,
          comisionMinEjemploUsd: costeMin,
          comisionMaxEjemploUsd: costeMax,
          tipoCambioEjemplo: fx,
          recibeMxn: redondear2((montoUsd - costeMax) * fx),
          recibeMinMxn: redondear2((montoUsd - costeMax) * fx),
          recibeMaxMxn: redondear2((montoUsd - costeMin) * fx),
        };
  const rutas = [wise, remitly, usdc];
  return rutas.sort((a, b) => {
    if (a.disponible !== b.disponible) return a.disponible ? -1 : 1;
    return (b.recibeMxn ?? 0) - (a.recibeMxn ?? 0);
  });
}

/** La vía que más MXN entrega (ejemplo), o null si ninguna disponible. */
export function mejorRuta(rutas: RutaEnvio[]): RutaEnvio | null {
  return rutas.find((r) => r.disponible) ?? null;
}

// ---------------------------------------------------------------------------
// Seguimiento SIMULADO (formulario demostrativo). Nada se persiste: el
// estado vive solo en la memoria del componente que lo usa. El folio es
// fijo y de ejemplo; los estados avanzan solo con el botón del usuario.
// ---------------------------------------------------------------------------

export const ENVIOS_ESTADOS = ["creado", "en-proceso", "entregado"] as const;
export type EnvioEstado = (typeof ENVIOS_ESTADOS)[number];

export interface SeguimientoEjemplo {
  folio: string;
  destinatario: string;
  ruta: RutaId;
  metodoCobro: MetodoCobro;
  montoUsd: number;
  recibeMxn: number | null;
  estadoIndex: number;
}

export const ENVIOS_FOLIO_EJEMPLO = "ENV-EJEMPLO-0001";

export function crearSeguimientoEjemplo(input: {
  destinatario: string;
  ruta: RutaId;
  metodoCobro: MetodoCobro;
  montoUsd: number;
  recibeMxn: number | null;
}): SeguimientoEjemplo {
  return {
    folio: ENVIOS_FOLIO_EJEMPLO,
    destinatario: input.destinatario.trim(),
    ruta: input.ruta,
    metodoCobro: input.metodoCobro,
    montoUsd: input.montoUsd,
    recibeMxn: input.recibeMxn,
    estadoIndex: 0,
  };
}

/** Avanza un estado (creado → en proceso → entregado); en el último se
 * queda. Función pura para poder probarla sin React. */
export function avanzarSeguimiento(s: SeguimientoEjemplo): SeguimientoEjemplo {
  return {
    ...s,
    estadoIndex: Math.min(s.estadoIndex + 1, ENVIOS_ESTADOS.length - 1),
  };
}

export function estadoActual(s: SeguimientoEjemplo): EnvioEstado {
  return ENVIOS_ESTADOS[s.estadoIndex];
}
