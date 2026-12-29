// Búsqueda de Inicio (2026-12-29): antes solo coincidía con título,
// texto y autor, aunque cada noticia muestra su fecha. Ahora también
// coincide con la fecha de publicación en ISO («2026-12») y formateada
// en el idioma activo (p. ej. «dic 2026»), mismo patrón que Talento
// (2026-12-28) y Espacio (2026-12-27). Solo filtra en cliente.
import type { HomePost } from "./api/types";

/** Texto buscable de una noticia: minúsculas, listo para includes. */
export function inicioSearchText(
  post: HomePost,
  fmtDate: (iso: string | null) => string,
): string {
  return [
    post.title,
    post.body,
    post.author_name,
    post.author_username ?? "",
    post.created_at ?? "",
    fmtDate(post.created_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesInicioSearch(
  post: HomePost,
  queryLower: string,
  fmtDate: (iso: string | null) => string,
): boolean {
  if (!queryLower) return true;
  return inicioSearchText(post, fmtDate).includes(queryLower);
}
