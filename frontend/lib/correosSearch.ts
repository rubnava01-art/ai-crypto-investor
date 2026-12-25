// Búsqueda del registro de Correos (2026-12-25): antes solo coincidía
// por asunto, destinatario y plantilla. Ahora también coincide con el
// estado (valor del API y etiqueta localizada, p. ej. «Enviado» o
// «Preparado»), el cuerpo del correo y la fecha de registro (ISO y
// formateada, p. ej. «2026-12»), mismo patrón que Referidos
// (2026-12-24) y Desarrollo (2026-12-23). Solo filtra en cliente las
// filas ya cargadas; no cambia datos.
import type { EmailLog } from "./api/types";

export interface CorreosSearchLabels {
  /** Etiqueta visible del estado (p. ej. «Enviado» / «Sent»). */
  statusLabel: string;
  /** Fecha formateada, o null sin fecha. */
  fmtDate: (iso: string | null) => string | null;
}

/** Texto buscable de un correo del registro: minúsculas, listo para includes. */
export function emailLogSearchText(log: EmailLog, labels: CorreosSearchLabels): string {
  return [
    log.subject,
    log.contact_name,
    log.contact_email,
    log.template_name,
    log.body,
    log.status,
    labels.statusLabel,
    log.created_at ?? "",
    labels.fmtDate(log.created_at) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿El correo coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesEmailLogSearch(
  log: EmailLog,
  queryLower: string,
  labels: CorreosSearchLabels,
): boolean {
  if (!queryLower) return true;
  return emailLogSearchText(log, labels).includes(queryLower);
}
