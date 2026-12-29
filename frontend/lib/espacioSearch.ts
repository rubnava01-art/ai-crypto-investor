// Búsqueda de Revelaciones de Espacio (2026-12-27): antes solo
// coincidía por título y texto. Ahora también coincide con la fecha
// de alta (ISO y formateada, p. ej. «2026-12» o «dic 2026»), mismo
// patrón que Privacidad (2026-12-26) y Correos (2026-12-25): el
// diario se recorre por cuándo se escribió una nota. Solo filtra en
// cliente las filas ya cargadas; no cambia datos.
import type { Revelation } from "./api/types";

/** Texto buscable de una revelación: minúsculas, listo para includes. */
export function revelationSearchText(
  item: Revelation,
  fmtDate: (iso: string | null) => string | null,
): string {
  return [
    item.title,
    item.text ?? "",
    item.created_at ?? "",
    fmtDate(item.created_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿La revelación coincide con la búsqueda (ya en minúsculas)? */
export function matchesRevelationSearch(
  item: Revelation,
  queryLower: string,
  fmtDate: (iso: string | null) => string | null,
): boolean {
  if (!queryLower) return true;
  return revelationSearchText(item, fmtDate).includes(queryLower);
}
