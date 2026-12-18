// Dominio marketing del API (NEST, 2026-11-17): citas y campañas de
// marketing general. Prefijo /api/business/marketing (Negocio > Marketing).
// Las citas usan ISO UTC con offset; el render usa America/Los_Angeles
// explícito (lib/dates.ts).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type {
  Appointment, AppointmentInput, AppointmentStatus, AppointmentUpdate,
  MarketingCampaign, MarketingCampaignInput,
} from "./types";

function qs(params: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const marketingApi = {
  // ---------- Citas ----------
  // Agenda casi estática (2026-12-04): GET /citas exige require_admin,
  // así que la lista es la misma para todos los lectores admin y solo
  // el admin escribe; el backend ya la marca Cache-Control private
  // max-age=60 (cache_control.py). Memo 60 s en cliente como
  // Facturas/CRM/Referidos, con la ruta completa (con filtros) como
  // clave para que cada vista tenga su propia entrada. Crear/editar/
  // borrar invalida el prefijo, así que tras guardar nunca se muestra
  // la lista vieja (el panel además recarga tras cada mutación; el
  // formulario del portal crea por este mismo POST, así que una reserva
  // del cliente también invalida). La señal del llamador (useAsyncLoad
  // al desmontar) NO se pasa al fetch memoizado: la petición en vuelo
  // es compartida y abortarla un consumidor dejaría a los demás sin
  // datos; el hook ya evita escribir tras desmontar con su guarda
  // `cancelled`. La agenda del portal (/portal/citas) NO se memoiza:
  // es por cliente vinculado.
  listAppointments: (
    filters?: { status?: AppointmentStatus; from?: string; to?: string; contact_id?: number },
    opts?: { signal?: AbortSignal },
  ) => {
    const path = `/api/business/marketing/citas${qs({
      status: filters?.status,
      from: filters?.from,
      to: filters?.to,
      contact_id: filters?.contact_id !== undefined ? String(filters.contact_id) : undefined,
    })}`;
    return catalogMemo.get<Appointment[]>(path, () =>
      request<Appointment[]>(path, { auth: true, retry: true }),
    );
  },
  createAppointment: (body: AppointmentInput) =>
    request<Appointment>("/api/business/marketing/citas", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/citas");
      return res;
    }),
  updateAppointment: (id: number, body: AppointmentUpdate) =>
    request<Appointment>(`/api/business/marketing/citas/${id}`, { method: "PATCH", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/citas");
      return res;
    }),
  deleteAppointment: (id: number) =>
    request<void>(`/api/business/marketing/citas/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/citas");
      return res;
    }),

  // ---------- Campañas de marketing ----------
  // Lista casi estática (2026-12-18, velocidad): memo 60 s en cliente
  // como las citas de arriba, con la ruta completa (con filtros) como
  // clave para que cada vista tenga su propia entrada. El GET filtra
  // por lector (el cliente vinculado solo ve sus campañas, D-01), así
  // que el backend NO le pone Cache-Control a propósito (como
  // /api/users): solo aplica este memo, que se vacía al cambiar el
  // token y vive en el navegador de una sola sesión. Solo el admin
  // escribe; crear/editar/borrar invalida el prefijo, así que tras
  // guardar nunca se muestra la lista vieja (el panel además recarga
  // tras cada mutación). Una edición del admin puede tardar hasta
  // 60 s en verse en la vista de un vinculado, el mismo margen ya
  // aceptado en Auditor. La señal del llamador (useAsyncLoad al
  // desmontar) NO se pasa al fetch memoizado: la petición en vuelo es
  // compartida y abortarla un consumidor dejaría a los demás sin
  // datos; el hook ya evita escribir tras desmontar con su guarda
  // `cancelled`. Las campañas del portal (/portal/campanas) NO se
  // memoizan: son por cliente vinculado.
  listCampaigns: (
    filters?: { status?: string; channel?: string; contact_id?: number },
    opts?: { signal?: AbortSignal },
  ) => {
    const path = `/api/business/marketing/campanas${qs({
      status: filters?.status,
      channel: filters?.channel,
      contact_id: filters?.contact_id !== undefined ? String(filters.contact_id) : undefined,
    })}`;
    return catalogMemo.get<MarketingCampaign[]>(path, () =>
      request<MarketingCampaign[]>(path, { auth: true, retry: true }),
    );
  },
  createCampaign: (body: MarketingCampaignInput) =>
    request<MarketingCampaign>("/api/business/marketing/campanas", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/campanas");
      return res;
    }),
  updateCampaign: (id: number, body: MarketingCampaignInput) =>
    request<MarketingCampaign>(`/api/business/marketing/campanas/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/campanas");
      return res;
    }),
  deleteCampaign: (id: number) =>
    request<void>(`/api/business/marketing/campanas/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/campanas");
      return res;
    }),
};
