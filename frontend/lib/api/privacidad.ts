// Dominio privacidad del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { ComplianceItem, ComplianceItemInput } from "./types";

export const privacidadApi = {
  // ---------- Privacidad y cumplimiento ----------
  // Lista casi estática (2026-12-04): GET /items no filtra por
  // usuario — las mismas filas para todos los lectores autenticados —
  // y solo el admin escribe (crear/editar/borrar exigen require_admin);
  // el backend ya la marca Cache-Control private max-age=60
  // (cache_control.py). Memo 60 s en cliente como Facturas/CRM, con
  // invalidación en cada mutación, así que tras guardar nunca se
  // muestra la lista vieja (el panel además recarga tras cada
  // mutación). Mismo trade-off aceptado que las demás listas
  // compartidas: el cambio de otro admin en otra pestaña puede tardar
  // hasta 60 s en verse.
  listComplianceItems: () =>
    catalogMemo.get<ComplianceItem[]>("/api/privacidad/items", () =>
      request<ComplianceItem[]>("/api/privacidad/items", { auth: true }),
    ),
  createComplianceItem: (body: ComplianceItemInput) =>
    request<ComplianceItem>("/api/privacidad/items", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/privacidad/items");
      return res;
    }),
  updateComplianceItem: (id: number, body: Partial<ComplianceItemInput>) =>
    request<ComplianceItem>(`/api/privacidad/items/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/privacidad/items");
      return res;
    }),
  deleteComplianceItem: (id: number) =>
    request<void>(`/api/privacidad/items/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/privacidad/items");
      return res;
    }),
};
