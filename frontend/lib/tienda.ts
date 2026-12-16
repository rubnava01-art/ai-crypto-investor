// Utilidades puras de Tienda (2026-12-03): sin React ni red, testeables
// con `npm test` (lib/tienda.test.ts).
// - slugify: genera el slug editable del panel admin a partir del nombre.
// - tiendaExternalKind: clasifica un external_url para la etiqueta honesta
//   del enlace externo (Hotmart / Square / genérico); nunca afirma que la
//   compra ocurra dentro de la plataforma.
// - TIENDA_SEED_CATEGORIES: categorías que el backend siembra; solo se
//   usan como sugerencias (datalist) del panel admin, nunca como catálogo
//   inventado: la lista real viene del API.

/** Categorías sembradas por el backend (contrato Agente 2). */
export const TIENDA_SEED_CATEGORIES: readonly string[] = ["Guías digitales", "Academia", "Servicios"];

/** Slug del Diplomado de IA en la Tienda: su botón principal paga en
 * el checkout de Square (external_url), no por solicitud de orden. */
export const TIENDA_DIPLOMADO_SLUG = "diplomado-inteligencia-artificial";

/** Href del CTA «Comprar» de un producto: el formulario de contacto
 * pre-rellena la solicitud de pedido (?producto=, lib/contacto.ts).
 * No hay checkout dentro de la plataforma. */
export function tiendaProductoContactoHref(slug: string): string {
  return `/contacto?producto=${encodeURIComponent(slug)}`;
}

/** «nombre» → slug URL: minúsculas, sin acentos, no alfanumérico → `-`,
 * guiones repetidos colapsados, sin guiones en los extremos. Vacío →
 * cadena vacía (el panel exige slug no vacío al guardar). */
export function slugifyTienda(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export type TiendaExternalKind = "hotmart" | "square" | "generic";

/** Clasifica el enlace externo por su dominio, sin inventar destino:
 * hotmart.com / go.hotmart.com → "hotmart"; square.link → "square";
 * cualquier otro http(s) → "generic"; vacío o no-URL → null (el
 * componente no muestra enlace externo). */
export function tiendaExternalKind(url: string | null | undefined): TiendaExternalKind | null {
  if (!url) return null;
  let host = "";
  try {
    host = new URL(url.trim()).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "hotmart.com" || host.endsWith(".hotmart.com") || host === "go.hotmart.com") return "hotmart";
  if (host === "square.link" || host.endsWith(".square.link")) return "square";
  return "generic";
}
