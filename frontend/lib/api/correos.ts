// Dominio correos del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { EmailLog, EmailLogStatus, EmailTemplate } from "./types";

export const correosApi = {
  // Plantillas casi estáticas (2026-11-23): las crea/borra solo el
  // admin y el backend ya las marca Cache-Control private max-age=60
  // (2026-11-19); memo 60 s en cliente como Facturas/Tendencias, con
  // la ruta completa (con limit/offset) como clave para que cada página
  // tenga su propia entrada. Crear/borrar invalida el prefijo, así que
  // tras guardar nunca se muestra la lista vieja (el panel además
  // recarga tras cada mutación).
  // La señal del llamador (useAsyncLoad al desmontar) NO se pasa al
  // fetch memoizado: la petición en vuelo es compartida y abortarla
  // un consumidor dejaría a los demás sin datos; el hook ya evita
  // escribir tras desmontar con su guarda `cancelled`.
  listEmailTemplates: (opts?: { signal?: AbortSignal; limit?: number; offset?: number }) => {
    const params = new URLSearchParams();
    if (opts?.limit != null) params.set("limit", String(opts.limit));
    if (opts?.offset != null) params.set("offset", String(opts.offset));
    const qs = params.toString();
    const path = `/api/correos/templates${qs ? `?${qs}` : ""}`;
    return catalogMemo.get<EmailTemplate[]>(path, () =>
      request<EmailTemplate[]>(path, { auth: true, retry: true }),
    );
  },
  createEmailTemplate: (body: { name: string; subject?: string; body?: string }) =>
    request<EmailTemplate>("/api/correos/templates", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/correos/templates");
      return res;
    }),
  deleteEmailTemplate: (id: number) =>
    request<void>(`/api/correos/templates/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/correos/templates");
      return res;
    }),
  // Historial de envíos (2026-11-29): la lista de logs es la misma
  // para todos los lectores (solo el admin escribe; los lectores
  // vinculados reciben 403) y cada panel que lo lee — Correos e
  // Historial del CRM — volvía a pedirlo al montar; memo 60 s en
  // cliente como Facturas/CRM, con la ruta completa (con limit/offset)
  // como clave para que cada página tenga su propia entrada.
  // Crear/cambiar estado/borrar invalida el prefijo, así que tras
  // guardar nunca se muestra la lista vieja (los paneles además
  // recargan tras cada mutación). Desde 2026-12-11 el backend también
  // la marca Cache-Control private max-age=60 (cache_control.py),
  // como las plantillas de arriba.
  // La señal del llamador (useAsyncLoad al desmontar) NO se pasa al
  // fetch memoizado: la petición en vuelo es compartida y abortarla
  // un consumidor dejaría a los demás sin datos; el hook ya evita
  // escribir tras desmontar con su guarda `cancelled`.
  listEmailLogs: (opts?: { signal?: AbortSignal; limit?: number; offset?: number }) => {
    const params = new URLSearchParams();
    if (opts?.limit != null) params.set("limit", String(opts.limit));
    if (opts?.offset != null) params.set("offset", String(opts.offset));
    const qs = params.toString();
    const path = `/api/correos/logs${qs ? `?${qs}` : ""}`;
    return catalogMemo.get<EmailLog[]>(path, () =>
      request<EmailLog[]>(path, { auth: true, retry: true }),
    );
  },
  createEmailLog: (body: { contact_id?: number | null; contact_name: string; contact_email?: string; template_name?: string; subject?: string; body?: string }) =>
    request<EmailLog>("/api/correos/logs", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/correos/logs");
      return res;
    }),
  updateEmailLogStatus: (id: number, status: EmailLogStatus) =>
    request<EmailLog>(`/api/correos/logs/${id}`, { method: "PATCH", auth: true, body: { status } }).then((res) => {
      catalogMemo.invalidate("/api/correos/logs");
      return res;
    }),
  deleteEmailLog: (id: number) =>
    request<void>(`/api/correos/logs/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/correos/logs");
      return res;
    }),
};
