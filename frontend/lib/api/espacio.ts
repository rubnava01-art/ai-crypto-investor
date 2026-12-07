// Dominio espacio del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { EmotionEntry, Revelation } from "./types";

export const espacioApi = {
  // Diario y emociones casi estáticos (2026-12-07): mismas filas para
  // todos los lectores admin (prueba ve listas vacías por la Decisión 6
  // del 2026-11-02: son datos personales del dueño), solo el admin
  // escribe; memo 60 s en cliente como Talento/Planillas, y el backend
  // los marca Cache-Control private max-age=60 (el memo vive en el
  // navegador de una sola sesión y se vacía al cambiar el token, así
  // que una lista no sobrevive a un cambio de rol). Crear/editar/borrar
  // invalida su prefijo, así que tras guardar nunca se muestra la
  // lista vieja (el panel además recarga tras cada mutación).
  listRevelations: () =>
    catalogMemo.get<Revelation[]>("/api/espacio/revelations", () =>
      request<Revelation[]>("/api/espacio/revelations", { auth: true }),
    ),
  createRevelation: (body: { title: string; text?: string }) =>
    request<Revelation>("/api/espacio/revelations", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/espacio/revelations");
      return res;
    }),
  deleteRevelation: (id: number) =>
    request<void>(`/api/espacio/revelations/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/espacio/revelations");
      return res;
    }),
  listEmotions: () =>
    catalogMemo.get<EmotionEntry[]>("/api/espacio/emotions", () =>
      request<EmotionEntry[]>("/api/espacio/emotions", { auth: true }),
    ),
  createEmotion: (body: { emotion: string; intensity: number; note?: string }) =>
    request<EmotionEntry>("/api/espacio/emotions", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/espacio/emotions");
      return res;
    }),
  updateEmotion: (id: number, body: { emotion: string; intensity: number; note?: string }) =>
    request<EmotionEntry>(`/api/espacio/emotions/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/espacio/emotions");
      return res;
    }),
  deleteEmotion: (id: number) =>
    request<void>(`/api/espacio/emotions/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/espacio/emotions");
      return res;
    }),
};
