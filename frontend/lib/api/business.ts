// Dominio business del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { BusinessArea, BusinessNote, BusinessNotificaciones, BusinessTask } from "./types";

// Listas casi estáticas (2026-12-12): memo 60 s en cliente como
// Talento/Riesgos/Planillas — el módulo Business exige rol admin
// también en lectura, las notas y tareas son las mismas para todo
// lector admin y solo el admin escribe; el backend además las marca
// Cache-Control private max-age=60 (cache_control.py). Cada mutación
// invalida su lista para que el panel, que recarga tras guardar,
// nunca muestre datos viejos. Crear/editar conocen el área por la
// respuesta y invalidan solo esa lista; borrar no la conoce (204 sin
// cuerpo), así que invalida las cuatro áreas de su tipo — sin tocar
// el memo de BI ni de citas, que viven bajo /api/business/marketing.
const BUSINESS_AREAS: BusinessArea[] = ["marketing", "ventas", "legal", "administrativo"];

function invalidateList(area: BusinessArea, kind: "notes" | "tasks") {
  catalogMemo.invalidate(`/api/business/${area}/${kind}`);
}

function invalidateAll(kind: "notes" | "tasks") {
  for (const area of BUSINESS_AREAS) invalidateList(area, kind);
}

export const businessApi = {
  // Notificaciones en la app (Fase 5b mejoras-v1, tarea 5): tareas no
  // hechas que vencen hoy o ya vencieron, en todas las áreas. NO hay
  // notificación por correo: PENDIENTE del proveedor (ver business.py).
  listNotificaciones: () =>
    request<BusinessNotificaciones>("/api/business/notificaciones", { auth: true, retry: true }),
  listBusinessNotes: (area: BusinessArea) =>
    catalogMemo.get<BusinessNote[]>(`/api/business/${area}/notes`, () =>
      request<BusinessNote[]>(`/api/business/${area}/notes`, { auth: true }),
    ),
  createBusinessNote: (area: BusinessArea, body: { title: string; body?: string }) =>
    request<BusinessNote>(`/api/business/${area}/notes`, { method: "POST", auth: true, body }).then((res) => {
      invalidateList(area, "notes");
      return res;
    }),
  updateBusinessNote: (id: number, body: { title?: string; body?: string }) =>
    request<BusinessNote>(`/api/business/notes/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      invalidateList(res.area, "notes");
      return res;
    }),
  deleteBusinessNote: (id: number) =>
    request<void>(`/api/business/notes/${id}`, { method: "DELETE", auth: true }).then((res) => {
      invalidateAll("notes");
      return res;
    }),
  listBusinessTasks: (area: BusinessArea) =>
    catalogMemo.get<BusinessTask[]>(`/api/business/${area}/tasks`, () =>
      request<BusinessTask[]>(`/api/business/${area}/tasks`, { auth: true }),
    ),
  createBusinessTask: (area: BusinessArea, body: { title: string; due_date?: string | null }) =>
    request<BusinessTask>(`/api/business/${area}/tasks`, { method: "POST", auth: true, body }).then((res) => {
      invalidateList(area, "tasks");
      return res;
    }),
  updateBusinessTask: (id: number, body: { title?: string; done?: boolean; due_date?: string | null }) =>
    request<BusinessTask>(`/api/business/tasks/${id}`, { method: "PATCH", auth: true, body }).then((res) => {
      invalidateList(res.area, "tasks");
      return res;
    }),
  deleteBusinessTask: (id: number) =>
    request<void>(`/api/business/tasks/${id}`, { method: "DELETE", auth: true }).then((res) => {
      invalidateAll("tasks");
      return res;
    }),

  // ---------- Perfil (paquete 2026-10-28) ----------,
};
