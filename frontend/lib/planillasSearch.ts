// Búsqueda de Planillas (2027-01-01): el periodo solo coincidía en
// su forma ISO («2026-12»), aunque en el resto de la plataforma las
// fechas se leen formateadas. Ahora también coincide con el mes
// formateado en el idioma activo, corto y largo (p. ej. «dic 2026»
// o «diciembre 2026»), mismo patrón que Talento (2026-12-28).
// Solo filtra en cliente las filas ya cargadas; no cambia datos.
import type { Planilla } from "./api/empresa";

/** «2026-12» → «dic 2026 diciembre 2026» en el locale activo.
 * Periodos que no son YYYY-MM se devuelven tal cual (ya van en el
 * texto buscable por su forma cruda). */
export function periodoSearchText(periodo: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(periodo.trim());
  if (!m) return "";
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return "";
  // Día 15 en UTC + timeZone UTC: el mes nunca se corre por zona.
  const d = new Date(Date.UTC(year, month - 1, 15));
  const short = new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
  const long = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
  // En español el largo trae «diciembre de 2026»: se añade también
  // sin el «de» para que «diciembre 2026» coincida tal como se teclea.
  const monthLong = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  }).format(d);
  return `${short} ${long} ${monthLong} ${year}`;
}

/** Texto buscable de una planilla: minúsculas, listo para includes. */
export function planillaSearchText(
  item: Planilla,
  estadoLabel: string,
  locale: string,
): string {
  return [
    item.periodo,
    periodoSearchText(item.periodo, locale),
    item.empleado_nombre,
    item.notas,
    item.estado,
    estadoLabel,
    String(item.monto),
    item.monto.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿La planilla coincide con la búsqueda (ya en minúsculas)? */
export function matchesPlanillaSearch(
  item: Planilla,
  queryLower: string,
  estadoLabel: string,
  locale: string,
): boolean {
  if (!queryLower) return true;
  return planillaSearchText(item, estadoLabel, locale).includes(queryLower);
}
