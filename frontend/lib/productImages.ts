// Portadas de productos y cursos (2026-12-17, orden de Rubén: un
// gráfico en el Diplomado y en los productos). El Diplomado usa su
// arte Canva (escalera de luz + red neuronal) compuesto como anuncio
// con el diseño del post publicado en Threads/Instagram (variante C,
// titular, precio y CTA verificados con el mapa de calor predictivo
// de la herramienta Mapa de calor publicitario, 2026-12-19) servido
// como WebP ligero; el resto son portadas SVG
// propias de marca en /productos/<slug>.svg (sin derechos de
// terceros, ~4 kB cada una). El backend sincroniza main_image de la
// Tienda con estas mismas rutas; este mapa es el respaldo del
// frontend y la fuente para la Academia (cuyos cursos no traen
// imagen en el API).

export const DIPLOMADO_COVER = "/diplomado-cover.webp";
export const DIPLOMADO_COVER_SM = "/diplomado-cover-640.webp";
export const DIPLOMADO_COVER_MD = "/diplomado-cover-960.webp";
export const DIPLOMADO_OG = "/diplomado-og.jpg";

const COVERS: Record<string, string> = {
  "diplomado-inteligencia-artificial": DIPLOMADO_COVER,
  "manual-ia-para-emprendedores": "/productos/manual-ia-para-emprendedores.svg",
  "manual-ia-emprendedores": "/productos/manual-ia-emprendedores.svg",
  "manual-de-claude": "/productos/manual-de-claude.svg",
  "manual-claude": "/productos/manual-claude.svg",
  "manual-de-marketing-2027": "/productos/manual-de-marketing-2027.svg",
  "manual-marketing-2027": "/productos/manual-marketing-2027.svg",
  "whatsapp-vende": "/productos/whatsapp-vende.svg",
  "sistema-de-contenido-con-ia": "/productos/sistema-de-contenido-con-ia.svg",
  "sistema-contenido-ia": "/productos/sistema-contenido-ia.svg",
  "marca-personal-rentable": "/productos/marca-personal-rentable.svg",
  "pack-creador-completo": "/productos/pack-creador-completo.svg",
  "academia-de-negocios": "/productos/academia-de-negocios.svg",
  "academia-habilidades-negocio": "/productos/academia-habilidades-negocio.svg",
  "guia-comandos-prompts-visuales": "/productos/guia-comandos-prompts-visuales.svg",
  "servicio-camisetas": "/productos/servicio-camisetas.svg",
  "servicio-publicitario": "/productos/servicio-publicitario.svg",
  "servicio-marketing": "/productos/servicio-marketing.svg",
};

export function productCover(slug: string): string | null {
  return COVERS[slug] ?? null;
}

/**
 * srcSet responsivo de una portada. Solo el Diplomado es un WebP
 * rasterizado; las demás portadas son SVG y escalan sin coste extra.
 */
export function productCoverSrcSet(slug: string): string | undefined {
  if (slug !== "diplomado-inteligencia-artificial") return undefined;
  return `${DIPLOMADO_COVER_SM} 640w, ${DIPLOMADO_COVER_MD} 960w, ${DIPLOMADO_COVER} 1200w`;
}

export function coverSlugs(): string[] {
  return Object.keys(COVERS);
}
