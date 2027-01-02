// Búsqueda de Control de usuarios (2026-12-31, Acceso): antes el
// plan pedido solo coincidía por su clave cruda («total») y la fecha
// de alta solo en ISO («2026-12»). Ahora también coincide por el
// nombre localizado del plan (p. ej. «Negocio Total») y por la fecha
// de alta formateada en el idioma activo (p. ej. «dic 2026»), mismo
// patrón que el Asistente del CRM (2026-12-30). Solo filtra en
// cliente; no cambia permisos ni la carga.
import type { AdminUser } from "./api/types";

export interface UsuariosSearchLabels {
  /** Nombre localizado del plan pedido (o la clave si no se conoce). */
  planLabel: string;
  /** Etiqueta localizada del rol (Prueba/Administrador/Super admin). */
  roleLabel: string;
  /** Etiqueta localizada de pendiente, o "" si la cuenta está activa. */
  pendingLabel: string;
}

/** Texto buscable de un usuario: minúsculas, listo para includes. */
export function usuariosSearchText(
  user: AdminUser,
  labels: UsuariosSearchLabels,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    user.username,
    user.email ?? "",
    user.display_name ?? "",
    user.requested_plan ?? "",
    labels.planLabel,
    user.role,
    user.status,
    user.status === "pending" ? "pendiente" : "activo",
    user.is_super_admin ? "super admin" : user.is_admin ? "administrador" : "prueba",
    labels.roleLabel,
    labels.pendingLabel,
    user.created_at ?? "",
    fmtDate(user.created_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesUsuariosSearch(
  user: AdminUser,
  queryLower: string,
  labels: UsuariosSearchLabels,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return usuariosSearchText(user, labels, fmtDate).includes(queryLower);
}
