// Dominio inicio del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request } from "./client";
import { catalogMemo } from "./memo";
import type { HomeComment, HomePost, HomePostInput } from "./types";

export const inicioApi = {
  // ---------- Inicio: noticias y comentarios ----------
  // Posts casi estáticos (P1, 2026-11-17): memo 60 s en cliente, como
  // Academia/Clases — el cliente envía no-store, así que este memo es lo
  // que evita el viaje al navegar dentro de /inicio. Las mutaciones
  // invalidan el prefijo, así que la lista tras guardar nunca muestra
  // datos viejos. La señal del llamador NO se
  // pasa al fetch memoizado (patrón Academia): un abort de un llamador
  // no debe tumbar la promesa compartida; la guarda `cancelled` de
  // useAsyncLoad ya evita escribir tras desmontar.
  listHomePosts: (_opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<HomePost[]>("/api/inicio/posts", () =>
      request<HomePost[]>("/api/inicio/posts", { auth: true, retry: true }),
    ),
  createHomePost: (body: HomePostInput) =>
    request<HomePost>("/api/inicio/posts", { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/inicio/posts");
      return res;
    }),
  updateHomePost: (id: number, body: Partial<HomePostInput>) =>
    request<HomePost>(`/api/inicio/posts/${id}`, { method: "PUT", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/inicio/posts");
      return res;
    }),
  deleteHomePost: (id: number) =>
    request<void>(`/api/inicio/posts/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/inicio/posts");
      return res;
    }),
  // Comentarios (2026-12-23, velocidad): abrir/cerrar el hilo de un
  // post volvía a pedirlos en cada apertura; memo 60 s por post como
  // los posts de arriba (backend sin Cache-Control; el memo se vacía
  // al cambiar el token). Crear o borrar un comentario invalida el
  // prefijo /api/inicio/posts/ (con barra final: cubre los hilos, no
  // la lista de posts), así que el hilo tras comentar nunca muestra
  // datos viejos; un comentario de otra persona puede tardar hasta
  // 60 s en verse, el mismo margen ya aceptado en las demás listas.
  // La señal del llamador NO se pasa al fetch memoizado (patrón
  // Inicio): un abort no debe tumbar la promesa compartida.
  listHomeComments: (postId: number, _opts?: { signal?: AbortSignal }) =>
    catalogMemo.get<HomeComment[]>(`/api/inicio/posts/${postId}/comments`, () =>
      request<HomeComment[]>(`/api/inicio/posts/${postId}/comments`, { auth: true, retry: true }),
    ),
  createHomeComment: (postId: number, body: { body: string }) =>
    request<HomeComment>(`/api/inicio/posts/${postId}/comments`, { method: "POST", auth: true, body }).then((res) => {
      catalogMemo.invalidate("/api/inicio/posts/");
      return res;
    }),
  deleteHomeComment: (id: number) =>
    request<void>(`/api/inicio/comments/${id}`, { method: "DELETE", auth: true }).then((res) => {
      catalogMemo.invalidate("/api/inicio/posts/");
      return res;
    }),

  // ---------- Inventario ----------,
};
