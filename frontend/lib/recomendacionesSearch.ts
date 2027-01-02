// Búsqueda de Recomendaciones (2026-12-31, Estudiar): antes solo
// coincidía por título, descripción, enlace y categoría; las fechas
// de alta y actualización ya venían en la respuesta pero no se
// podían buscar. Ahora también coincide por fecha de alta y de
// actualización (ISO y formateada, p. ej. «dic 2026» o «2026-12»
// para ver las de un mes), mismo patrón que Inicio (2026-12-29).
// Solo filtra en cliente las recomendaciones ya cargadas.
import type { Recommendation } from "./api/types";

/** Texto buscable de una recomendación: minúsculas, listo para includes. */
export function recomendacionesSearchText(
  rec: Recommendation,
  categoryLabel: string,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    rec.title,
    rec.description ?? "",
    rec.url ?? "",
    rec.category,
    categoryLabel,
    rec.created_at ?? "",
    fmtDate(rec.created_at),
    rec.updated_at ?? "",
    fmtDate(rec.updated_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesRecomendacionesSearch(
  rec: Recommendation,
  queryLower: string,
  categoryLabel: string,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return recomendacionesSearchText(rec, categoryLabel, fmtDate).includes(queryLower);
}
