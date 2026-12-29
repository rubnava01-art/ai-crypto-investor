// Búsqueda de Privacidad y cumplimiento (2026-12-26): antes solo
// coincidía por título, descripción y notas. Ahora también coincide
// con la categoría y el estado (valor del API y etiqueta localizada,
// p. ej. «cookies», «completado» o «en curso») y con las fechas de
// alta y actualización (ISO y formateada, p. ej. «2026-12»), mismo
// patrón que Correos (2026-12-25) y Referidos (2026-12-24). Solo
// filtra en cliente las filas ya cargadas; no cambia datos.
import type { ComplianceItem } from "./api/types";

export interface PrivacidadSearchLabels {
  /** Etiqueta visible de la categoría (p. ej. «Documentos»). */
  categoryLabel: string;
  /** Etiqueta visible del estado (p. ej. «En curso»). */
  statusLabel: string;
  /** Fecha formateada, o null sin fecha. */
  fmtDate: (iso: string | null) => string | null;
}

/** Texto buscable de una tarea: minúsculas, listo para includes. */
export function complianceSearchText(
  item: ComplianceItem,
  labels: PrivacidadSearchLabels,
): string {
  return [
    item.title,
    item.description,
    item.notes,
    item.category,
    labels.categoryLabel,
    item.status,
    labels.statusLabel,
    item.created_at ?? "",
    labels.fmtDate(item.created_at) ?? "",
    item.updated_at ?? "",
    labels.fmtDate(item.updated_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿La tarea coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesComplianceSearch(
  item: ComplianceItem,
  queryLower: string,
  labels: PrivacidadSearchLabels,
): boolean {
  if (!queryLower) return true;
  return complianceSearchText(item, labels).includes(queryLower);
}
