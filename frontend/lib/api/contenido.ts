// Dominio contenido del API (NEST, 2026-11-17): Nest Content Engine.
// Reutiliza sin cambios los endpoints de Crear (copies + tendencias); las
// plantillas se generan POR REGLAS en el servidor (source "plantilla"),
// nunca con el modelo de IA.
import { request } from "./client";
import { catalogMemo } from "./memo";
import type {
  BrandBrief, BrandBriefInput, BrandBriefSummary, ContentIdea, ContentIdeaInput, ContentIdeaStatus, ContentItem, ContentItemInput,
  ContentItemUpdate, ContentTemplate, ContentTemplateInput, TemplateGeneration,
} from "./types";

function qs(params: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const contenidoApi = {
  // ---------- Ideas ----------
  // Memo 60 s en cliente (2026-12-20): el GET filtra por lector
  // vinculado en servidor (D-01: el vinculado solo ve sus ideas), así
  // que el backend NO le pone Cache-Control a propósito (como las
  // campañas de marketing, 2026-12-18) y solo aplica este memo, que
  // se vacía al cambiar el token; solo el admin escribe y cada
  // mutación invalida el prefijo. La señal del llamador no se pasa al
  // fetch memoizado (mismo criterio que listTemplates).
  listIdeas: (
    filters?: { status?: ContentIdeaStatus; contact_id?: number },
    _opts?: { signal?: AbortSignal },
  ) => {
    const path = `/api/business/marketing/contenido/ideas${qs({
      status: filters?.status,
      contact_id: filters?.contact_id !== undefined ? String(filters.contact_id) : undefined,
    })}`;
    return catalogMemo.get<ContentIdea[]>(path, () =>
      request<ContentIdea[]>(path, { auth: true, retry: true }),
    );
  },
  createIdea: (body: ContentIdeaInput) =>
    request<ContentIdea>("/api/business/marketing/contenido/ideas", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/ideas");
      return res;
    }),
  updateIdea: (id: number, body: Partial<ContentIdeaInput>) =>
    request<ContentIdea>(`/api/business/marketing/contenido/ideas/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/ideas");
      return res;
    }),
  deleteIdea: (id: number) =>
    request<void>(`/api/business/marketing/contenido/ideas/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/ideas");
      return res;
    }),

  // ---------- Plantillas (reglas, no IA) ----------
  listTemplates: (opts?: { signal?: AbortSignal }) =>
    request<ContentTemplate[]>("/api/business/marketing/contenido/plantillas", {
      auth: true, retry: true, signal: opts?.signal,
    }),
  createTemplate: (body: ContentTemplateInput) =>
    request<ContentTemplate>("/api/business/marketing/contenido/plantillas", { method: "POST", auth: true, body }),
  updateTemplate: (id: number, body: Partial<ContentTemplateInput>) =>
    request<ContentTemplate>(`/api/business/marketing/contenido/plantillas/${id}`, { method: "PUT", auth: true, body }),
  deleteTemplate: (id: number) =>
    request<void>(`/api/business/marketing/contenido/plantillas/${id}`, { method: "DELETE", auth: true }),
  generateFromTemplate: (body: { template_id: number; variables: { tema: string; negocio?: string; llamada?: string } }) =>
    request<TemplateGeneration>("/api/business/marketing/contenido/generar-desde-plantilla", {
      method: "POST", auth: true, body,
    }),

  // ---------- Calendario de contenido ----------
  // Memo 60 s en cliente (2026-12-20): igual que las ideas, el GET
  // filtra por lector vinculado (D-01), así que el backend NO le pone
  // Cache-Control y solo aplica este memo (vacío al cambiar el token);
  // la clave lleva el rango y los filtros, y cada mutación invalida
  // el prefijo /calendario, que cubre todos los rangos guardados.
  listCalendar: (
    range: { from: string; to: string },
    filters?: { platform?: string; status?: string },
    _opts?: { signal?: AbortSignal },
  ) => {
    const path = `/api/business/marketing/contenido/calendario${qs({
      from: range.from, to: range.to,
      platform: filters?.platform, status: filters?.status,
    })}`;
    return catalogMemo.get<ContentItem[]>(path, () =>
      request<ContentItem[]>(path, { auth: true, retry: true }),
    );
  },
  createCalendarItem: (body: ContentItemInput) =>
    request<ContentItem>("/api/business/marketing/contenido/calendario", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/calendario");
      return res;
    }),
  updateCalendarItem: (id: number, body: ContentItemUpdate) =>
    request<ContentItem>(`/api/business/marketing/contenido/calendario/${id}`, { method: "PATCH", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/calendario");
      return res;
    }),
  deleteCalendarItem: (id: number) =>
    request<void>(`/api/business/marketing/contenido/calendario/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/calendario");
      return res;
    }),

  // ---------- Brief de marca (test exprés, solo admin) ----------
  // Memo 60 s en cliente (2026-12-21): ambos GET exigen require_admin
  // y devuelven lo mismo a todo lector admin; el backend NO les pone
  // Cache-Control y dos sitios los pedían en cada montaje (la pestaña
  // de brief y el selector de plantillas piden la lista; cambiar de
  // cliente re-pedía el brief). La señal del llamador no se pasa al
  // fetch memoizado (mismo criterio que listIdeas). Guardar invalida
  // el prefijo, que cubre lista y cada brief; crear/editar/borrar un
  // contacto del CRM también lo invalida (la lista muestra nombres y
  // progreso por contacto, lib/api/crm.ts) y guardar el brief desde
  // el portal también (es la misma fila, lib/api/portal.ts).
  listBriefs: (_opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<BrandBriefSummary[]>("/api/business/marketing/contenido/briefs", () =>
      request<BrandBriefSummary[]>("/api/business/marketing/contenido/briefs", {
        auth: true, retry: true,
      }),
    ),
  getBrief: (contactId: number, _opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<BrandBrief>(`/api/business/marketing/contenido/briefs/${contactId}`, () =>
      request<BrandBrief>(`/api/business/marketing/contenido/briefs/${contactId}`, {
        auth: true, retry: true,
      }),
    ),
  saveBrief: (contactId: number, body: BrandBriefInput) =>
    request<BrandBrief>(`/api/business/marketing/contenido/briefs/${contactId}`, {
      method: "PUT", auth: true, body,
    }).then((res) => {
      catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
      return res;
    }),
};
