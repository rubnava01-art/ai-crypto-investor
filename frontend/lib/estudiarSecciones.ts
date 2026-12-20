// Secciones de /estudiar y resolución de anclas (2026-12-20).
//
// Antes, el reintento de desplazamiento al cargar solo atendía las
// anclas #herramienta-* de Clases: un enlace a /estudiar#estudiar-
// diplomado (p. ej. desde el catálogo de herramientas o la Tienda)
// aterrizaba arriba de la página y el Diplomado —5ª sección apilada—
// no se encontraba sin bajar varias pantallas. Este módulo puro
// resuelve cualquier ancla conocida de la página (secciones
// #estudiar-* y herramientas #herramienta-*) para que la página
// desplace a ella y marque la pestaña activa correcta.

export const ESTUDIAR_SECTION_IDS = [
  "estudiar-manuales",
  "estudiar-juego",
  "estudiar-videos",
  "estudiar-academia",
  "estudiar-diplomado",
  "estudiar-clases",
  "estudiar-rutas",
] as const;

export type EstudiarSectionId = (typeof ESTUDIAR_SECTION_IDS)[number];

/** Sección dueña de una ancla #herramienta-* (viven en Clases). */
const HERRAMIENTA_SECTION: EstudiarSectionId = "estudiar-clases";

/**
 * Resuelve el fragmento de la URL a { elemento, sección activa }.
 * Devuelve null si el fragmento no es una ancla conocida de la
 * página (sin desplazamiento forzado para anclas ajenas).
 */
export function resolverAnclaEstudiar(
  hash: string,
): { elementoId: string; seccionId: EstudiarSectionId } | null {
  const id = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!id) return null;
  if ((ESTUDIAR_SECTION_IDS as readonly string[]).includes(id)) {
    return { elementoId: id, seccionId: id as EstudiarSectionId };
  }
  if (id.startsWith("herramienta-")) {
    return { elementoId: id, seccionId: HERRAMIENTA_SECTION };
  }
  return null;
}
