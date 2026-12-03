// Dominio referidos del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { Referral, ReferralCampaign, ReferralCampaignInput, ReferralInput, ReferralStatus } from "./types";

export const referidosApi = {
  // Campañas casi estáticas (2026-12-02): la misma lista para todos
  // los lectores no vinculados, solo el admin las crea/edita/cambia de
  // estado, y el backend ya las marca Cache-Control private max-age=60
  // (cache_control.py); memo 60 s en cliente como Facturas/CRM, con la
  // ruta completa (con filtro de estado) como clave para que cada vista
  // tenga su propia entrada. Crear/editar/cambiar estado invalida el
  // prefijo, así que tras guardar nunca se muestra la lista vieja (el
  // panel además recarga tras cada mutación). Registrar un referido o
  // cambiar su estado también cambia los conteos de la campaña, así que
  // esas dos mutaciones invalidan el mismo prefijo.
  // La señal del llamador (useAsyncLoad al desmontar) NO se pasa al
  // fetch memoizado: la petición en vuelo es compartida y abortarla
  // un consumidor dejaría a los demás sin datos; el hook ya evita
  // escribir tras desmontar con su guarda `cancelled`.
  listReferralCampaigns: (status?: string, opts?: { signal?: AbortSignal }) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const path = `/api/referrals/campaigns${qs}`;
    return catalogMemo.get<ReferralCampaign[]>(path, () =>
      request<ReferralCampaign[]>(path, { auth: true, retry: true }),
    );
  },
  createReferralCampaign: (body: ReferralCampaignInput) =>
    request<ReferralCampaign>("/api/referrals/campaigns", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/referrals/campaigns");
      return res;
    }),
  updateReferralCampaign: (id: number, body: ReferralCampaignInput) =>
    request<ReferralCampaign>(`/api/referrals/campaigns/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/referrals/campaigns");
      return res;
    }),
  // Referidos por campaña (2026-12-03): misma lista para todos los
  // lectores no vinculados, solo el admin registra o cambia estados, y
  // el backend ya la marca Cache-Control private max-age=60
  // (cache_control.py, regla de prefijo como las tareas de
  // Desarrollo); memo 60 s en cliente como las campañas, con la ruta
  // completa (con filtro de estado) como clave. Registrar un referido
  // o cambiar su estado invalida el prefijo
  // /api/referrals/campaigns, que cubre también estas claves (la ruta
  // de cambio de estado no lleva el id de campaña, así que no se
  // puede invalidar más fino — era el punto que el 2026-12-02 dejó
  // pendiente). La señal del llamador NO se pasa al fetch memoizado,
  // mismo patrón que las campañas.
  listReferrals: (campaignId: number, status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const path = `/api/referrals/campaigns/${campaignId}/referrals${qs}`;
    return catalogMemo.get<Referral[]>(path, () =>
      request<Referral[]>(path, { auth: true, retry: true }),
    );
  },
  registerReferral: (campaignId: number, body: ReferralInput) =>
    request<Referral>(`/api/referrals/campaigns/${campaignId}/referrals`, { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/referrals/campaigns");
      return res;
    }),
  updateReferralStatus: (id: number, status: ReferralStatus) =>
    request<Referral>(`/api/referrals/referrals/${id}`, { method: "PATCH", auth: true, body: { status } }).then((res) => {
      catalogMemo.invalidate("/api/referrals/campaigns");
      return res;
    }),
};
