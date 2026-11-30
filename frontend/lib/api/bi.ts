// Dominio BI del API (NEST, 2026-11-17): Nest Business Intelligence.
// Todo require_admin en el backend. Ventas = facturas PAGADAS; sin costos
// registrados, rentabilidad es null + costos_sin_datos: true. El frontend
// nunca suma facturas en el navegador: los agregados los calcula el servidor.
//
// Agregados casi estáticos (2026-11-30): resumen, ventas, clientes y
// costos son los mismos para todos los lectores admin y cada visita a
// Análisis de datos volvía a pedir los cuatro; memo 60 s en cliente
// como Facturas/CRM/Inventario, con la ruta completa (con rango y
// filtros) como clave para que cada vista tenga su propia entrada. El
// backend también los marca Cache-Control private max-age=60
// (cache_control.py). Crear/editar/borrar un costo invalida el prefijo
// /api/business/marketing/bi; las mutaciones de facturas (crear/cambiar
// estado/borrar, en lib/api/facturas.ts) también lo invalidan, porque
// ventas y resumen dependen de las facturas pagadas. Los cambios de
// contactos del CRM pueden tardar hasta 60 s en reflejarse en
// clientes: el mismo límite aceptado para el resto de listas.
// La señal del llamador (useAsyncLoad al desmontar) NO se pasa al
// fetch memoizado: la petición en vuelo es compartida y abortarla
// un consumidor dejaría a los demás sin datos; el hook ya evita
// escribir tras desmontar con su guarda `cancelled`.
import { request } from "./client";
import { catalogMemo } from "./memo";
import type {
  BiClientes, BiResumen, BiVentasPoint, BusinessCost, BusinessCostCategory,
  BusinessCostInput, BusinessCostUpdate,
} from "./types";

function qs(params: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

const BI_PREFIX = "/api/business/marketing/bi";

export const biApi = {
  getResumen: (range: { from: string; to: string }, opts?: { signal?: AbortSignal }) => {
    const path = `${BI_PREFIX}/resumen${qs({ from: range.from, to: range.to })}`;
    return catalogMemo.get<BiResumen>(path, () =>
      request<BiResumen>(path, { auth: true, retry: true }),
    );
  },
  listVentas: (
    range: { from: string; to: string },
    filters?: { contact_id?: number },
    opts?: { signal?: AbortSignal },
  ) => {
    const path = `${BI_PREFIX}/ventas${qs({
      from: range.from, to: range.to,
      contact_id: filters?.contact_id !== undefined ? String(filters.contact_id) : undefined,
    })}`;
    return catalogMemo.get<BiVentasPoint[]>(path, () =>
      request<BiVentasPoint[]>(path, { auth: true, retry: true }),
    );
  },
  getClientes: (opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<BiClientes>(`${BI_PREFIX}/clientes`, () =>
      request<BiClientes>(`${BI_PREFIX}/clientes`, { auth: true, retry: true }),
    ),
  // ---------- Costos (admin) ----------
  listCosts: (
    filters?: { from?: string; to?: string; category?: BusinessCostCategory },
    opts?: { signal?: AbortSignal },
  ) => {
    const path = `${BI_PREFIX}/costos${qs({
      from: filters?.from, to: filters?.to, category: filters?.category,
    })}`;
    return catalogMemo.get<BusinessCost[]>(path, () =>
      request<BusinessCost[]>(path, { auth: true, retry: true }),
    );
  },
  createCost: (body: BusinessCostInput) =>
    request<BusinessCost>(`${BI_PREFIX}/costos`, { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate(BI_PREFIX);
      return res;
    }),
  updateCost: (id: number, body: BusinessCostUpdate) =>
    request<BusinessCost>(`${BI_PREFIX}/costos/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate(BI_PREFIX);
      return res;
    }),
  deleteCost: (id: number) =>
    request<void>(`${BI_PREFIX}/costos/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate(BI_PREFIX);
      return res;
    }),
};
