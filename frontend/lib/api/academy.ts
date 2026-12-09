// Dominio academy del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request, getToken, fetchTimed, API_URL, errorDetail, handleUnauthorized, ApiError, DEFAULT_TIMEOUT_MS, uiLang } from "./client";
import { catalogMemo } from "./memo";
import type { AcademyCourse, AcademyEnrollment, CourseKind } from "./types";

export const academyApi = {
  // Catálogo casi estático (2026-11-17): memo 60 s en cliente; el
  // backend además lo marca Cache-Control private max-age=60, pero el
  // cliente envía no-store, así que este memo es lo que evita el viaje
  // al navegar dentro de /estudiar. updateCourse invalida el prefijo.
  listCourses: () =>
    catalogMemo.get<AcademyCourse[]>("/api/academy/courses", () =>
      request<AcademyCourse[]>("/api/academy/courses", { auth: true }),
    ),
  updateCourse: (
    id: number,
    body: { title?: string; description?: string; price_usd?: string; kind?: CourseKind; buy_url?: string; delivery_note?: string },
  ) =>
    request<AcademyCourse>(`/api/academy/courses/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/academy/courses");
      return res;
    }),
  // Alumnos por curso (2026-12-09): GET exige require_admin, así que
  // la lista es la misma para todos los lectores admin y solo el admin
  // escribe (inscribir/editar/borrar matrícula); el backend la marca
  // Cache-Control private max-age=60 (cache_control.py, regla de
  // prefijo como las tareas de Desarrollo). Memo 60 s en cliente con
  // la ruta del curso como clave; cada mutación de matrícula invalida
  // el prefijo /api/academy/courses/ (con barra final: no toca el
  // catálogo de cursos, cuya clave no lleva esa barra).
  listStudents: (courseId: number) =>
    catalogMemo.get<AcademyEnrollment[]>(`/api/academy/courses/${courseId}/students`, () =>
      request<AcademyEnrollment[]>(`/api/academy/courses/${courseId}/students`, { auth: true }),
    ),
  createEnrollment: (body: { contact_id: number; course_id: number; purchased?: boolean; delivered?: boolean; notes?: string }) =>
    request<AcademyEnrollment>("/api/academy/enrollments", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/academy/courses/");
      return res;
    }),
  updateEnrollment: (id: number, body: { purchased?: boolean; delivered?: boolean; notes?: string }) =>
    request<AcademyEnrollment>(`/api/academy/enrollments/${id}`, { method: "PATCH", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/academy/courses/");
      return res;
    }),
  deleteEnrollment: (id: number) =>
    request<void>(`/api/academy/enrollments/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/academy/courses/");
      return res;
    }),

  // Descarga de un PDF real de la Academia: fetch con el token guardado ->
  // blob -> descarga del navegador (el endpoint exige autenticación).,
  // Descarga de un PDF real de la Academia: fetch con el token guardado ->
  // blob -> descarga del navegador (el endpoint exige autenticación).
  downloadCoursePdf: async (courseId: number, filename: string): Promise<void> => {
    const token = getToken();
    const path = `/api/academy/courses/${courseId}/download`;
    const res = await fetchTimed(
      `${API_URL}${path}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      },
      DEFAULT_TIMEOUT_MS,
      path,
    );
    if (!res.ok) {
      if (res.status === 401) handleUnauthorized();
      const detail = await errorDetail(res);
      throw new ApiError(
        res.status,
        detail ||
          (uiLang() === "en"
            ? `Could not download the PDF (${res.status})`
            : `No se pudo descargar el PDF (${res.status})`),
        { detail: detail || undefined },
      );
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
  },
};
