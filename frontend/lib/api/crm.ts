// Dominio crm del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import {
  request, API_URL, getToken,
  fetchTimed, handleUnauthorized, errorDetail, errorKeyForStatus,
  DEFAULT_TIMEOUT_MS, ApiError,
} from "./client";
import { catalogMemo } from "./memo";
import type { CrmContact, CrmContactInput, CrmImportResult, CrmReminder, CrmResumen, CrmStage, CrmStageHistory } from "./types";

// Tope de tamaño de un CSV a importar (2026-12-02, F20): 2 MB, el mismo
// que el backend (B7). Se comprueba en el cliente antes de enviar.
export const MAX_CSV_BYTES = 2 * 1024 * 1024;

// Descarga autenticada de un CSV (Fase 5b, tarea 1): el token Bearer no
// viaja en un <a href>, así que se pide con fetch y se entrega como blob.
// 2026-12-02 (F20): pasa por el cliente central — fetchTimed con timeout
// de 30 s (antes sin timeout: un backend dormido colgaba la descarga
// para siempre), 401 centralizado (handleUnauthorized, como request())
// y error con ApiError mapeable a i18n (antes Error genérico).
async function downloadCsv(path: string, filename: string): Promise<void> {
  const token = getToken();
  const res = await fetchTimed(
    `${API_URL}${path}`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    DEFAULT_TIMEOUT_MS,
    path,
  );
  if (res.status === 401) {
    handleUnauthorized();
    throw new ApiError(401, "Unauthorized", { key: "unauthorized" });
  }
  if (!res.ok) {
    const detail = await errorDetail(res);
    throw new ApiError(res.status, detail || res.statusText, {
      key: errorKeyForStatus(res.status),
      detail: detail || undefined,
    });
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


export const crmApi = {
  // Resumen y lista casi estáticos (2026-11-28): la lista de contactos
  // y su resumen son los mismos para todos los lectores (solo el admin
  // escribe; prueba queda fuera por require_modulo("crm") y los
  // lectores vinculados reciben 403) y cada panel que los lee — CRM,
  // Facturas, Correos, Referidos, Desarrollo, Academia, Perfil,
  // Historial y Asistente — volvía a pedirlos al montar; memo 60 s en
  // cliente como Facturas/Inventario/Desarrollo, con la ruta completa
  // (con q/status) como clave para que cada filtro tenga su propia
  // entrada. Crear/editar/borrar invalida el prefijo, así que tras
  // guardar nunca se muestra la lista vieja (los paneles además
  // recargan tras cada mutación). El backend NO marca estas rutas con
  // Cache-Control (cache_control.py las excluye a propósito): solo
  // aplica el memo del cliente.
  // La señal del llamador (useAsyncLoad al desmontar) NO se pasa al
  // fetch memoizado: la petición en vuelo es compartida y abortarla
  // un consumidor dejaría a los demás sin datos; los hooks ya evitan
  // escribir tras desmontar con su guarda `cancelled`.
  getCrmResumen: () =>
    catalogMemo.get<CrmResumen>("/api/crm/contacts/resumen", () =>
      request<CrmResumen>("/api/crm/contacts/resumen", { auth: true, retry: true }),
    ),
  listContacts: (q?: string, status?: string, stage?: string, opts?: { signal?: AbortSignal }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (stage) params.set("stage", stage);
    const qs = params.toString();
    const path = `/api/crm/contacts${qs ? `?${qs}` : ""}`;
    return catalogMemo.get<CrmContact[]>(path, () =>
      request<CrmContact[]>(path, { auth: true, retry: true }),
    );
  },
  // Los contactos también alimentan la lista de briefs de marca
  // (nombre y progreso por contacto, memo 2026-12-21 en
  // lib/api/contenido.ts) y la de vínculos del Portal (2026-12-30:
  // GET /portal/vinculos devuelve TODOS los contactos con nombre,
  // correo y user_id en vivo, así que un alta, un renombre o un
  // borrado dejaba la lista de vínculos vieja hasta 60 s): cada
  // mutación invalida también esos prefijos, como las facturas
  // invalidan BI. El cambio de etapa
  // (updateContactStage) no toca nombre ni progreso del brief, así
  // que no necesita invalidar briefs.
  createContact: (body: CrmContactInput) =>
    request<CrmContact>("/api/crm/contacts", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/crm/contacts");
      catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
      catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
      return res;
    }),
  updateContact: (id: number, body: CrmContactInput) =>
    request<CrmContact>(`/api/crm/contacts/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/crm/contacts");
      catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
      catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
      return res;
    }),
  deleteContact: (id: number) =>
    request<void>(`/api/crm/contacts/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/crm/contacts");
      catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
      catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
      return res;
    }),

  // ---------- Etapas de venta (Fase 5b mejoras-v1, tarea 1) ----------
  // Cambio rápido de etapa: PUT parcial (solo stage); el backend
  // registra el cambio en el historial solo si la etapa cambia.
  updateContactStage: (id: number, stage: CrmStage) =>
    request<CrmContact>(`/api/crm/contacts/${id}`, { method: "PUT", auth: true, body: { stage } }),
  getStageHistory: (id: number) =>
    request<CrmStageHistory[]>(`/api/crm/contacts/${id}/historial`, { auth: true, retry: true }),

  // ---------- Recordatorios ----------
  listReminders: (contactId: number) =>
    request<CrmReminder[]>(`/api/crm/contacts/${contactId}/recordatorios`, { auth: true, retry: true }),
  createReminder: (contactId: number, body: { remind_date: string; note?: string }) =>
    request<CrmReminder>(`/api/crm/contacts/${contactId}/recordatorios`, { method: "POST", auth: true, body }),
  updateReminder: (id: number, body: { remind_date?: string; note?: string; done?: boolean }) =>
    request<CrmReminder>(`/api/crm/contacts/recordatorios/${id}`, { method: "PATCH", auth: true, body }),
  deleteReminder: (id: number) =>
    request<void>(`/api/crm/contacts/recordatorios/${id}`, { method: "DELETE", auth: true }),

  // ---------- CSV: plantilla, exportar, importar ----------
  // La importación envía el texto del archivo tal cual (text/csv): sin
  // multipart, porque python-multipart no es dependencia del backend.
  // 2026-12-02 (F20): tope de tamaño en cliente, 2 MB — el backend
  // rechaza cuerpos mayores (B7); no gastar la subida si el archivo ya
  // lo supera. El 413 lo mapea el panel a su mensaje i18n (csvTooLarge).
  downloadTemplate: () => downloadCsv("/api/crm/contacts/plantilla", "contactos-plantilla.csv"),
  exportContacts: () => downloadCsv("/api/crm/contacts/export", "contactos.csv"),
  importContacts: async (csvText: string): Promise<CrmImportResult> => {
    const bytes = new TextEncoder().encode(csvText).length;
    if (bytes > MAX_CSV_BYTES) {
      throw new ApiError(413, "CSV too large", { key: "unknown" });
    }
    const token = getToken();
    const res = await fetchTimed(
      `${API_URL}/api/crm/contacts/import`,
      {
        method: "POST",
        headers: {
          "Content-Type": "text/csv",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: csvText,
      },
      DEFAULT_TIMEOUT_MS,
      "/api/crm/contacts/import",
    );
    if (res.status === 401) {
      handleUnauthorized();
      throw new ApiError(401, "Unauthorized", { key: "unauthorized" });
    }
    if (!res.ok) {
      const detail = await errorDetail(res);
      throw new ApiError(res.status, detail || res.statusText, {
        key: errorKeyForStatus(res.status),
        detail: detail || undefined,
      });
    }
    const result = (await res.json()) as CrmImportResult;
    // Port 2026-12-21: importar crea contactos, así que la lista de
    // briefs (nombre y progreso por contacto) también queda vieja;
    // 2026-12-30: y la de vínculos del Portal, por lo mismo.
    catalogMemo.invalidate("/api/business/marketing/contenido/briefs");
    catalogMemo.invalidate("/api/business/marketing/portal/vinculos");
    return result;
  },
};
