// Estrategia de camisetas (2026-12-30, orden de Rubén): calculadora
// honesta de costo/margen + plan de venta. Módulo PURO, 100 % navegador.
// Sin promesas de ventas ni ingresos: solo aritmética con los números
// que escribe el usuario.

export interface CamisetasInput {
  /** Costo de la prenda en blanco (USD). */
  prenda: number;
  /** Impresión / bordado por unidad (USD). */
  impresion: number;
  /** Envío o entrega por unidad (USD). */
  envio: number;
  /** Comisión de la plataforma/pasarela en % del precio (0-90). */
  comisionPct: number;
  /** Precio de venta por unidad (USD). */
  precio: number;
  /** Costo fijo a recuperar: diseño, muestras, equipo (USD). */
  costoFijo: number;
  /** Margen objetivo en % para el precio recomendado (0-90). */
  margenObjetivoPct: number;
}

export interface CamisetasResultado {
  costoUnidad: number;
  comisionUnidad: number;
  gananciaUnidad: number;
  margenPct: number;
  /** Unidades para recuperar el costo fijo; null si no hay ganancia. */
  unidadesEquilibrio: number | null;
  /** Precio que deja el margen objetivo tras comisión; null si imposible. */
  precioRecomendado: number | null;
  veredicto: "perdida" | "justo" | "sano";
}

const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

export function calcularCamisetas(input: CamisetasInput): CamisetasResultado {
  const prenda = clamp(input.prenda, 0, 100000);
  const impresion = clamp(input.impresion, 0, 100000);
  const envio = clamp(input.envio, 0, 100000);
  const comisionPct = clamp(input.comisionPct, 0, 90);
  const precio = clamp(input.precio, 0, 1000000);
  const costoFijo = clamp(input.costoFijo, 0, 10000000);
  const margenObjetivoPct = clamp(input.margenObjetivoPct, 0, 90);

  const costoUnidad = prenda + impresion + envio;
  const comisionUnidad = (precio * comisionPct) / 100;
  const gananciaUnidad = precio - costoUnidad - comisionUnidad;
  const margenPct = precio > 0 ? (gananciaUnidad / precio) * 100 : 0;
  const unidadesEquilibrio =
    gananciaUnidad > 0 ? Math.ceil(costoFijo / gananciaUnidad) : null;
  const divisor = 1 - comisionPct / 100 - margenObjetivoPct / 100;
  const precioRecomendado = divisor > 0 ? costoUnidad / divisor : null;
  const veredicto =
    gananciaUnidad <= 0 ? "perdida" : margenPct < 25 ? "justo" : "sano";
  return {
    costoUnidad,
    comisionUnidad,
    gananciaUnidad,
    margenPct,
    unidadesEquilibrio,
    precioRecomendado,
    veredicto,
  };
}

/** Pasos del plan de 7 días (claves i18n paso1..paso7). */
export const PASOS_CAMISETAS = [1, 2, 3, 4, 5, 6, 7] as const;
/** Canales de venta (claves i18n canal1..canal4). */
export const CANALES_CAMISETAS = [1, 2, 3, 4] as const;
