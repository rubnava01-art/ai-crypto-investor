// Búsqueda de Business — notas y tareas (2027-01-01, interfaz):
// las listas por área no tenían buscador, a diferencia del resto de
// paneles (Talento, Planillas, Riesgos…). Un solo buscador filtra
// notas (título y texto) y tareas (título y estado hecho/pendiente,
// con su etiqueta localizada) y ambas por fecha de alta y
// actualización (ISO y formateada, p. ej. «dic 2026»). Solo filtra
// en cliente las filas ya cargadas; no cambia datos ni permisos.
import type { BusinessNote, BusinessTask } from "./api/types";

/** Texto buscable de una nota: minúsculas, listo para includes. */
export function businessNoteSearchText(
  note: BusinessNote,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    note.title,
    note.body,
    note.created_at ?? "",
    fmtDate(note.created_at),
    note.updated_at ?? "",
    fmtDate(note.updated_at),
  ]
    .join(" ")
    .toLowerCase();
}

/** Texto buscable de una tarea: minúsculas, listo para includes. */
export function businessTaskSearchText(
  task: BusinessTask,
  doneLabel: string,
  pendingLabel: string,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    task.title,
    task.done ? "done" : "pending",
    task.done ? doneLabel : pendingLabel,
    task.created_at ?? "",
    fmtDate(task.created_at),
    task.updated_at ?? "",
    fmtDate(task.updated_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesBusinessNoteSearch(
  note: BusinessNote,
  queryLower: string,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return businessNoteSearchText(note, fmtDate).includes(queryLower);
}

export function matchesBusinessTaskSearch(
  task: BusinessTask,
  queryLower: string,
  doneLabel: string,
  pendingLabel: string,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return businessTaskSearchText(task, doneLabel, pendingLabel, fmtDate).includes(
    queryLower,
  );
}
