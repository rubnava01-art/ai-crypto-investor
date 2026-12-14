// Dominio auditor del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { WebAudit } from "./types";

export const auditorApi = {
  // ---------- Auditor web ----------
  // Mejora diaria 2026-12-14 (velocidad): el historial de auditorías se
  // memoiza 60 s en cliente (mismo patrón que Tendencias 2026-12-13).
  // Es una lectura por usuario para quien no es admin (el admin ve
  // todas), así que el backend NO le pone Cache-Control y solo aplica
  // este memo; el memo se vacía al cambiar el token, así que ningún
  // historial sobrevive a un cambio de sesión. Auditar escribe una fila
  // nueva, así que invalida el prefijo al terminar: la lista tras
  // auditar nunca muestra datos viejos. Una auditoría de otra persona
  // puede tardar hasta 60 s en aparecer en la vista del admin, el
  // mismo margen ya aceptado en las demás listas.
  runWebAudit: async (url: string) => {
    const result = await request<WebAudit>("/api/auditor/audits", { method: "POST", auth: true, body: { url } });
    catalogMemo.invalidate("/api/auditor/audits");
    return result;
  },

  // ---------- Analizador IA ----------,
  listWebAudits: () =>
    catalogMemo.get<WebAudit[]>("/api/auditor/audits", () =>
      request<WebAudit[]>("/api/auditor/audits", { auth: true }),
    ),

  // ---------- Privacidad y cumplimiento ----------,
};
