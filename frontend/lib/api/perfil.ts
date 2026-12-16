// Dominio perfil del API (extraído de lib/api.ts en Fase 4, sin cambios de comportamiento).
import { request, clearMeCache } from "./client";
import { catalogMemo } from "./memo";
import type { UserProfile, UserProfileInput } from "./types";

export const perfilApi = {
  // ---------- Perfil (paquete 2026-10-28) ----------
  // Mejora diaria 2026-12-16 (velocidad): el perfil propio se memoiza
  // 60 s en cliente, mismo patrón por usuario que Tendencias
  // (2026-12-13) y Auditor (2026-12-14). Lo leen dos sitios
  // (ProfileMenu en cada montaje y PerfilPanel) y cada navegación
  // volvía a pedirlo. Es lectura por usuario: el backend NO le pone
  // Cache-Control (cache_control.py solo marca listas compartidas),
  // así que solo aplica este memo, que se vacía entero al cambiar el
  // token y nunca sobrevive a un cambio de sesión. Guardar el perfil
  // invalida el prefijo, así que la lectura tras guardar nunca
  // muestra datos viejos. getUserProfile NO se memoiza: hoy no tiene
  // llamadores y es lectura de terceros.
  getMyProfile: () =>
    catalogMemo.get<UserProfile>("/api/profile/me", () =>
      request<UserProfile>("/api/profile/me", { auth: true }),
    ),
  updateMyProfile: (body: UserProfileInput) => {
    const p = request<UserProfile>("/api/profile/me", { method: "PUT", auth: true, body });
    // El /me memoizado no incluye el perfil, pero se invalida igual para
    // que ningún panel conserve datos viejos del usuario; el memo del
    // perfil (2026-12-16) se invalida con su prefijo.
    p.then(() => {
      clearMeCache();
      catalogMemo.invalidate("/api/profile/me");
    }).catch(() => undefined);
    return p;
  },
  getUserProfile: (id: number) =>
    request<UserProfile>(`/api/profile/users/${id}`, { auth: true }),

  // ---------- Chat en vivo ----------,
};
