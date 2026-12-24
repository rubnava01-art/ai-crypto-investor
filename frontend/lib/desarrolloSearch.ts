// Búsqueda de Desarrollo digital (2026-12-23): antes el filtro
// miraba título, empresa y notas; ahora también coincide con la
// etapa (valor del API y etiqueta localizada, p. ej. «Diagnóstico»),
// el avance de tareas como se ve en la tarjeta («2/5») y las fechas
// de alta y actualización (ISO y formateadas, p. ej. «2026-12» para
// ver lo tocado en un mes), mismo patrón que Academia (2026-12-22) y
// Clases (2026-12-21). Solo filtra en cliente; no cambia datos.
import type { DigitalProject } from "./api/types";

export interface DesarrolloSearchLabels {
  /** Etiqueta visible de la etapa (p. ej. «Diagnóstico» / «Diagnosis»). */
  stageLabel: string;
  /** Fecha formateada, o null sin fecha. */
  fmtDate: (iso: string | null) => string | null;
}

/** Texto buscable de un proyecto: todo en minúsculas, listo para includes. */
export function desarrolloSearchText(
  project: DigitalProject,
  labels: DesarrolloSearchLabels,
): string {
  return [
    project.title,
    project.contact_name ?? "",
    project.notes ?? "",
    project.stage,
    labels.stageLabel,
    `${project.done_count}/${project.tasks_count}`,
    project.created_at ?? "",
    labels.fmtDate(project.created_at) ?? "",
    project.updated_at ?? "",
    labels.fmtDate(project.updated_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿El proyecto coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesDesarrolloSearch(
  project: DigitalProject,
  queryLower: string,
  labels: DesarrolloSearchLabels,
): boolean {
  if (!queryLower) return true;
  return desarrolloSearchText(project, labels).includes(queryLower);
}
