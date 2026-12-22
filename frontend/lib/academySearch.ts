// Búsqueda de Academia (2026-12-22): antes el filtro miraba título,
// descripción, slug, tipo (valor del API), nota de entrega y
// descargas; ahora también coincide con la etiqueta localizada del
// tipo («Guía»/«Guide»), el precio (crudo y como «$49.99 USD» de la
// tarjeta), la etiqueta «Gratis»/«Free» cuando el precio es 0 y la
// fecha de alta (ISO y formateada, p. ej. «2026-12» para ver lo
// añadido en un mes), mismo patrón que Clases (2026-12-21) e
// Inventario (2026-12-20). Solo filtra en cliente; no cambia datos.
import type { AcademyCourse } from "./api/types";
import { isFreePrice } from "./format";

export interface AcademySearchLabels {
  /** Etiqueta visible del tipo (p. ej. «Guía» / «Guide»). */
  kindLabel: string;
  /** Etiqueta visible de gratis (p. ej. «Gratis» / «Free»). */
  freeLabel: string;
  /** Fecha de alta formateada, o null sin fecha. */
  fmtDate: (iso: string | null) => string | null;
}

/** Texto buscable de un curso: todo en minúsculas, listo para includes. */
export function academySearchText(course: AcademyCourse, labels: AcademySearchLabels): string {
  return [
    course.title,
    course.description ?? "",
    course.slug,
    course.kind,
    labels.kindLabel,
    course.delivery_note ?? "",
    course.price_usd,
    `$${course.price_usd} USD`,
    isFreePrice(course.price_usd) ? labels.freeLabel : "",
    course.created_at ?? "",
    labels.fmtDate(course.created_at) ?? "",
    ...(course.downloads ?? []).flatMap((d) => [d.title, d.filename]),
  ]
    .join(" ")
    .toLowerCase();
}

/** ¿El curso coincide con la búsqueda (ya en minúsculas y sin espacios)? */
export function matchesAcademySearch(
  course: AcademyCourse,
  queryLower: string,
  labels: AcademySearchLabels,
): boolean {
  if (!queryLower) return true;
  return academySearchText(course, labels).includes(queryLower);
}
