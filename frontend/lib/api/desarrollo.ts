// Dominio desarrollo del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { DigitalProject, DigitalProjectInput, DigitalProjectUpdate, DigitalTask } from "./types";

export const desarrolloApi = {
  // ---------- Desarrollo digital ----------
  // Listas compartidas, solo el admin escribe (2026-11-27): memo 60 s
  // en cliente, mismo patrón que facturas/inventario — cada montaje de
  // DesarrolloPanel y cada cambio de proyecto volvían a pedir las
  // listas. Las 6 mutaciones invalidan el prefijo
  // /api/desarrollo/projects (cubre proyectos y tareas por proyecto),
  // así que tras guardar nunca se muestra la lista vieja. La señal del
  // llamador NO se pasa al fetch memoizado (la petición en vuelo es
  // compartida, como en correos/plantillas).
  listDigitalProjects: () =>
    catalogMemo.get<DigitalProject[]>("/api/desarrollo/projects", () =>
      request<DigitalProject[]>("/api/desarrollo/projects", { auth: true }),
    ),
  createDigitalProject: (body: DigitalProjectInput) =>
    request<DigitalProject>("/api/desarrollo/projects", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),
  updateDigitalProject: (id: number, body: DigitalProjectUpdate) =>
    request<DigitalProject>(`/api/desarrollo/projects/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),
  deleteDigitalProject: (id: number) =>
    request<void>(`/api/desarrollo/projects/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),
  listDigitalTasks: (projectId: number) =>
    catalogMemo.get<DigitalTask[]>(`/api/desarrollo/projects/${projectId}/tasks`, () =>
      request<DigitalTask[]>(`/api/desarrollo/projects/${projectId}/tasks`, { auth: true }),
    ),
  createDigitalTask: (projectId: number, body: { title: string }) =>
    request<DigitalTask>(`/api/desarrollo/projects/${projectId}/tasks`, { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),
  updateDigitalTask: (id: number, body: { title?: string; done?: boolean }) =>
    request<DigitalTask>(`/api/desarrollo/tasks/${id}`, { method: "PATCH", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),
  deleteDigitalTask: (id: number) =>
    request<void>(`/api/desarrollo/tasks/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/desarrollo/projects");
      return res;
    }),

  // ---------- Tendencias ----------,
};
