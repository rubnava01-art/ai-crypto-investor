// Helpers puros del detalle de Academia (2026-12-14).
//
// El servidor calcula el ahorro real del Pack (suma de los 6 ebooks −
// precio del Pack) y lo entrega como strings de dinero; aquí solo se
// decide si hay algo honesto que mostrar: sin ahorro positivo no se
// muestra ninguna línea de ahorro (nunca un número inventado).

export interface SavingsInfo {
  separateTotal: string;
  savings: string;
}

const toNumber = (v: string | null | undefined): number | null => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Ahorro mostrable solo si el servidor lo calculó y es positivo. */
export function savingsInfo(
  separateTotalUsd: string | null | undefined,
  savingsUsd: string | null | undefined,
): SavingsInfo | null {
  const total = toNumber(separateTotalUsd);
  const savings = toNumber(savingsUsd);
  if (total === null || savings === null || savings <= 0 || total <= 0) return null;
  return { separateTotal: total.toFixed(2), savings: savings.toFixed(2) };
}

/** PDFs que trae el producto (descargas reales del payload). */
export function pdfCount(downloads: unknown[] | null | undefined): number {
  return Array.isArray(downloads) ? downloads.length : 0;
}
