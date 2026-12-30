// Búsqueda de vínculos del Portal (2026-12-30, Acceso): antes solo
// coincidía por nombre del contacto, su correo, el usuario vinculado
// y la etiqueta vinculado/sin vincular. Ahora también coincide con
// el correo y el nombre visible del usuario vinculado (los que el
// admin ya ve y busca en Control de usuarios desde 2026-12-20), su
// rol (valor del API + etiqueta localizada, p. ej. «prueba») y su
// estado de cuenta, para localizar un vínculo por la cuenta y no
// solo por el contacto. Solo filtra en cliente las filas cargadas.
import type { AdminUser, PortalVinculo } from "./api/types";

export interface PortalVinculoSearchLabels {
  linkedLabel: string;
  notLinkedLabel: string;
  /** Etiqueta localizada del rol del usuario vinculado ("" si no hay). */
  roleLabel: string;
}

/** Texto buscable de un vínculo: minúsculas, listo para includes. */
export function portalVinculoSearchText(
  vinculo: PortalVinculo,
  user: AdminUser | undefined,
  labels: PortalVinculoSearchLabels,
): string {
  return [
    vinculo.name,
    vinculo.email,
    user?.username ?? "",
    user?.email ?? "",
    user?.display_name ?? "",
    user?.role ?? "",
    labels.roleLabel,
    user?.status ?? "",
    vinculo.user_id ? labels.linkedLabel : labels.notLinkedLabel,
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesPortalVinculoSearch(
  vinculo: PortalVinculo,
  user: AdminUser | undefined,
  queryLower: string,
  labels: PortalVinculoSearchLabels,
): boolean {
  if (!queryLower) return true;
  return portalVinculoSearchText(vinculo, user, labels).includes(queryLower);
}
