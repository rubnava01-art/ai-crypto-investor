// Dominio tendencias del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { TrendResearch, TrendSearch } from "./types";

export const tendenciasApi = {
  // ---------- Tendencias ----------
  // Mejora diaria 2026-12-13 (velocidad): el historial de búsquedas se
  // memoiza 60 s en cliente (mismo patrón que lib/api/users.ts, sin
  // Cache-Control en el backend porque es una lectura por usuario).
  // El memo se vacía entero al cambiar el token, así que el historial
  // de una sesión nunca sobrevive a otra. Investigar escribe una fila
  // nueva en el historial, así que invalida el prefijo al terminar:
  // la lista tras investigar nunca muestra datos viejos.
  researchTrends: async (keyword: string) => {
    const result = await request<TrendResearch>(`/api/tendencias/research?keyword=${encodeURIComponent(keyword)}`, { auth: true });
    catalogMemo.invalidate("/api/tendencias/searches");
    return result;
  },
  listTrendSearches: () =>
    catalogMemo.get("/api/tendencias/searches", () =>
      request<TrendSearch[]>("/api/tendencias/searches", { auth: true }),
    ),

  // ---------- Auditor web ----------,
};
