// Dominio Tienda del API (2026-12-03). Contrato del backend (Agente 2,
// implementación en paralelo, no tocar):
// - GET /api/tienda/products?category=&q= (público, sin auth): solo
//   activos. GET /api/tienda/products/{slug} (público): un activo.
// - GET /api/tienda/admin/products (require_admin): incluye borradores.
// - POST / PUT / DELETE /api/tienda/admin/products[/id] (require_admin).
// El 404 de getProduct se propaga como ApiError (status 404): la página
// de detalle lo convierte en notFound().
//
// Rendimiento (2026-12-17, tráfico Instagram/ManyChat): la lista
// pública se memoiza 60 s en cliente (mismo patrón que Academia; las
// mutaciones admin invalidan el prefijo) y en servidor acepta
// `revalidate` para ISR: /tienda pinta con productos en el HTML y
// /tienda/[slug] regenera cada 300 s sin pagar la API en cada visita.
// El backend marca estos GET como caché pública (cache_control.py).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { TiendaProduct, TiendaProductInput } from "./types";

/** Segundos de ISR para el catálogo público en servidor. */
export const TIENDA_REVALIDATE_S = 300;

export const tiendaApi = {
  listProducts: (opts?: { category?: string; q?: string; revalidate?: number }) => {
    const params = new URLSearchParams();
    if (opts?.category) params.set("category", opts.category);
    if (opts?.q) params.set("q", opts.q);
    const qs = params.toString();
    const path = `/api/tienda/products${qs ? `?${qs}` : ""}`;
    const fetcher = () =>
      request<TiendaProduct[]>(path, {
        retry: true,
        nextRevalidate: opts?.revalidate,
      });
    // En servidor manda el ISR de Next; el memo es del navegador.
    return typeof window === "undefined"
      ? fetcher()
      : catalogMemo.get<TiendaProduct[]>(path, fetcher);
  },
  getProduct: (slug: string, opts?: { revalidate?: number }) =>
    request<TiendaProduct>(`/api/tienda/products/${encodeURIComponent(slug)}`, {
      retry: true,
      nextRevalidate: opts?.revalidate,
    }),
  listAdminProducts: () =>
    request<TiendaProduct[]>("/api/tienda/admin/products", { auth: true, retry: true }),
  createProduct: (body: TiendaProductInput) =>
    request<TiendaProduct>("/api/tienda/admin/products", { method: "POST", auth: true, body }).then(
      (res) => {
        catalogMemo.invalidate("/api/tienda/products");
        return res;
      },
    ),
  updateProduct: (id: number, body: Partial<TiendaProductInput>) =>
    request<TiendaProduct>(`/api/tienda/admin/products/${id}`, { method: "PUT", auth: true, body }).then(
      (res) => {
        catalogMemo.invalidate("/api/tienda/products");
        return res;
      },
    ),
  deleteProduct: (id: number) =>
    request<void>(`/api/tienda/admin/products/${id}`, { method: "DELETE", auth: true }).then(
      (res) => {
        catalogMemo.invalidate("/api/tienda/products");
        return res;
      },
    ),
};
