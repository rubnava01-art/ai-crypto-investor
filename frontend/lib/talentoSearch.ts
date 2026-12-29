// Búsqueda de Talento humano (2026-12-28): antes la fecha de
// ingreso solo coincidía en ISO («2026-12-20» o «2026-12»), aunque
// en el resto de la plataforma las fechas se leen formateadas.
// Ahora también coincide con la fecha formateada en el idioma
// activo (p. ej. «20 dic 2026» o «dic 2026»), mismo patrón que
// Espacio/Revelaciones (2026-12-27) y Privacidad (2026-12-26).
// Solo filtra en cliente las filas ya cargadas; no cambia datos.
import type { Empleado } from "./api/empresa";

/** Texto buscable de un empleado: minúsculas, listo para includes. */
export function empleadoSearchText(
  item: Empleado,
  estadoLabel: string,
  fmtDate: (iso: string | null) => string | null,
): string {
  return [
    item.nombre,
    item.puesto,
    item.contacto,
    item.notas,
    item.estado,
    estadoLabel,
    item.fecha_ingreso ?? "",
    fmtDate(item.fecha_ingreso) ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿El empleado coincide con la búsqueda (ya en minúsculas)? */
export function matchesEmpleadoSearch(
  item: Empleado,
  queryLower: string,
  estadoLabel: string,
  fmtDate: (iso: string | null) => string | null,
): boolean {
  if (!queryLower) return true;
  return empleadoSearchText(item, estadoLabel, fmtDate).includes(queryLower);
}
