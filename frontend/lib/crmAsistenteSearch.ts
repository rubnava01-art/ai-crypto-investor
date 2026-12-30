// Búsqueda del Asistente del CRM (2026-12-30): antes solo coincidía
// por nombre, correo y teléfono, aunque el Gestor de Clientes ya
// busca también por nota, origen y estado en el servidor (2026-12-19).
// Ahora el asistente coincide además con notas, etiquetas, origen y
// estado (valor del API + etiqueta localizada) y fecha de alta (ISO
// y formateada, p. ej. «dic 2026»), mismo patrón que Inicio
// (2026-12-29). Solo filtra en cliente los contactos ya cargados.
import type { CrmContact } from "./api/types";

export interface CrmAsistenteSearchLabels {
  sourceLabel: string;
  statusLabel: string;
}

/** Texto buscable de un contacto: minúsculas, listo para includes. */
export function crmAsistenteSearchText(
  contact: CrmContact,
  labels: CrmAsistenteSearchLabels,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    contact.name,
    contact.email,
    contact.phone,
    contact.notes,
    contact.tags.join(" "),
    contact.source,
    labels.sourceLabel,
    contact.status,
    labels.statusLabel,
    contact.created_at ?? "",
    fmtDate(contact.created_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesCrmAsistenteSearch(
  contact: CrmContact,
  queryLower: string,
  labels: CrmAsistenteSearchLabels,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return crmAsistenteSearchText(contact, labels, fmtDate).includes(queryLower);
}
