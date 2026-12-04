// Dominio Tienda del API (2026-12-03). Contrato del backend (Agente 2,
// implementación en paralelo, no tocar):
// - GET /api/tienda/products?category=&q= (público, sin auth): solo
//   activos. GET /api/tienda/products/{slug} (público): un activo.
// - GET /api/tienda/admin/products (require_admin): incluye borradores.
// - POST / PUT / DELETE /api/tienda/admin/products[/id] (require_admin).
// La lista pública no se memoiza: el catálogo lo gestiona el admin y
// cada visita debe ver lo último (el panel admin recarga tras mutar).
// El 404 de getProduct se propaga como ApiError (status 404): la página
// de detalle lo convierte en notFound().
import { request } from "./client";
import type { TiendaProduct, TiendaProductInput } from "./types";

export const tiendaApi = {
  listProducts: (opts?: { category?: string; q?: string }) => {
    const params = new URLSearchParams();
    if (opts?.category) params.set("category", opts.category);
    if (opts?.q) params.set("q", opts.q);
    const qs = params.toString();
    return request<TiendaProduct[]>(`/api/tienda/products${qs ? `?${qs}` : ""}`, { retry: true });
  },
  getProduct: (slug: string) =>
    request<TiendaProduct>(`/api/tienda/products/${encodeURIComponent(slug)}`, { retry: true }),
  listAdminProducts: () =>
    request<TiendaProduct[]>("/api/tienda/admin/products", { auth: true, retry: true }),
  createProduct: (body: TiendaProductInput) =>
    request<TiendaProduct>("/api/tienda/admin/products", { method: "POST", auth: true, body }),
  updateProduct: (id: number, body: Partial<TiendaProductInput>) =>
    request<TiendaProduct>(`/api/tienda/admin/products/${id}`, { method: "PUT", auth: true, body }),
  deleteProduct: (id: number) =>
    request<void>(`/api/tienda/admin/products/${id}`, { method: "DELETE", auth: true }),
};
