// Dominio portal del API (NEST, 2026-11-17): Nest Client Portal.
// SOLO endpoints /api/business/marketing/portal/* — el frontend del portal
// nunca llama a listContacts / listInvoices / listReferralCampaigns.
// El contact_id nunca viene del cliente: el servidor lo deriva del vínculo
// usuario↔contacto; solo el admin pasa ?contact_id= para la vista previa.
import { request } from "./client";
import { catalogMemo } from "./memo";
import type {
  Appointment, BrandBrief, BrandBriefInput, PortalCampaignsResponse, PortalInvoice, PortalMeResponse,
  PortalResumen, PortalTasksResponse, PortalVinculo, PortalVinculoInput,
} from "./types";

function previewQs(contactId?: number): string {
  return contactId !== undefined ? `?contact_id=${contactId}` : "";
}

export const portalApi = {
  /** Ficha del cliente vinculado. Admin: ?contact_id= para vista previa. */
  getPortalMe: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<PortalMeResponse>(`/api/business/marketing/portal/me${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  listPortalCampaigns: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<PortalCampaignsResponse>(`/api/business/marketing/portal/campanas${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  listPortalInvoices: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<PortalInvoice[]>(`/api/business/marketing/portal/facturas${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  listPortalTasks: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<PortalTasksResponse>(`/api/business/marketing/portal/tareas${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  listPortalAppointments: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<Appointment[]>(`/api/business/marketing/portal/citas${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  getPortalResumen: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<PortalResumen>(`/api/business/marketing/portal/resumen${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  // ---------- Brief de marca (test exprés, 8 preguntas) ----------
  // Cliente: su propio brief (el servidor deriva el contacto del
  // vínculo). Admin: ?contact_id= para la vista previa.
  getPortalBrief: (contactId?: number, opts?: { signal?: AbortSignal }) =>
    request<BrandBrief>(`/api/business/marketing/portal/brief${previewQs(contactId)}`, {
      auth: true, retry: true, signal: opts?.signal,
    }),
  // Guardar el brief desde el portal escribe la misma fila que lee
  // el Content Engine: invalida el memo de briefs (2026-12-21,
  // lib/api/contenido.ts) para que la vista admin no muestre el
  // brief viejo tras guardar en la vista previa.
  savePortalBrief: (body: BrandBriefInput, contactId?: number) =>
    request<BrandBrief>(`/api/business/marketing/portal/brief${previewQs(contactId)}`, {
      method: "PUT", auth: true, body,
    }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
      return res;
    }),
  // ---------- Vínculos usuario↔cliente (solo admin) ----------
  // Mejora diaria 2026-12-15 (velocidad/Acceso): la lista de vínculos
  // se memoiza 60 s en cliente, mismo patrón que la lista de usuarios
  // (2026-11-29). GET exige require_admin y devuelve las mismas filas
  // a todo lector admin; la leen dos sitios (el gestor de vínculos y
  // el selector de cliente del portal) y cada montaje volvía a
  // pedirla. Crear o borrar un vínculo invalida el prefijo, así que
  // la lista tras guardar nunca muestra datos viejos (el panel además
  // recarga tras cada mutación). El backend NO le pone Cache-Control
  // a propósito (como /api/users: la lista lleva correos de clientes):
  // solo aplica este memo, que se vacía al cambiar el token. La señal
  // del llamador NO se pasa al fetch memoizado (patrón Inicio): un
  // abort de un llamador no debe tumbar la promesa compartida; la
  // guarda de cancelación de useAsyncLoad ya evita escribir tras
  // desmontar. Un vínculo creado en otra pestaña puede tardar hasta
  // 60 s en verse, el mismo margen ya aceptado en las demás listas.
  listVinculos: (_opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<PortalVinculo[]>("/api/business/marketing/portal/vinculos", () =>
      request<PortalVinculo[]>("/api/business/marketing/portal/vinculos", {
        auth: true, retry: true,
      }),
    ),
  createVinculo: (body: PortalVinculoInput) =>
    request<PortalVinculo>("/api/business/marketing/portal/vinculos", {
      method: "POST", auth: true, body,
    }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
      return res;
    }),
  deleteVinculo: (contactId: number) =>
    request<void>(`/api/business/marketing/portal/vinculos/${contactId}`, {
      method: "DELETE", auth: true,
    }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
      return res;
    }),
};
