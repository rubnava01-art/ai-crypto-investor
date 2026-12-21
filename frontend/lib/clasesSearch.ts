// Búsqueda de Clases (2026-12-21): antes el filtro solo miraba
// título, descripción y URL; ahora también coincide con la fecha
// programada (ISO y formateada igual que en la fila, p. ej.
// "2026-12" para ver las clases de un mes o "dic" en español), la
// duración (cruda y como "60 min", igual que en la fila) y la fecha
// de alta (ISO y formateada, para las grabadas sin fecha
// programada), mismo patrón que Videos (2026-12-19) e Inventario
// (2026-12-20). Solo filtra en cliente; no cambia datos.
import type { EduClass } from "./api/types";

export interface ClasesSearchLabels {
  /** Fecha y hora formateadas igual que en la fila, o null sin fecha. */
  fmtDateTime: (iso: string | null) => string | null;
}

/** Texto buscable de una clase: todo en minúsculas, listo para includes. */
export function clasesSearchText(clase: EduClass, labels: ClasesSearchLabels): string {
  return [
    clase.title,
    clase.description,
    clase.url,
    clase.scheduled_at ?? "",
    labels.fmtDateTime(clase.scheduled_at) ?? "",
    clase.duration_min !== null ? String(clase.duration_min) : "",
    clase.duration_min !== null ? `${clase.duration_min} min` : "",
    clase.created_at ?? "",
    labels.fmtDateTime(clase.created_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿La clase coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesClasesSearch(
  clase: EduClass,
  queryLower: string,
  labels: ClasesSearchLabels,
): boolean {
  if (!queryLower) return true;
  return clasesSearchText(clase, labels).includes(queryLower);
}
