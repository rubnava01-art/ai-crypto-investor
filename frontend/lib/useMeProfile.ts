// Perfil /me tri-estado (2026-12-02, F19): los paneles no deben asumir
// "no admin" cuando /me todavía no resolvió o falló. Antes cada panel
// hacía `api.me().catch(() => setMe(null))` y un fallo de red ocultaba
// en silencio las funciones de admin. Ahora:
//   loading — /me en vuelo: skeleton en las zonas de admin.
//   ready   — /me resolvió: isAdmin es fiable.
//   error   — /me falló: banner con reintento (ApiErrorBanner), nunca
//             asumir false.
// `skip` es para invitados: /me no tiene fila de usuario y un 401
// expulsaría la prueba (ver InicioPanel); con skip el estado es
// "ready" con me null (no admin) desde el primer render.
// api.me() ya está memoizado 60 s en el cliente (fetchMe), así que los
// tres paneles comparten la misma respuesta sin peticiones extra.
"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type MeResponse } from "./api";
import { useCancelled } from "./useLoad";

export type MeProfileState = "loading" | "ready" | "error";

export function useMeProfile({ skip = false }: { skip?: boolean } = {}) {
  const isCancelled = useCancelled();
  const [me, setMe] = useState<MeResponse | null>(null);
  // Siempre "loading" al inicio (también en el servidor): `skip` se
  // decide en cliente (isGuest lee localStorage) y un inicial distinto
  // entre servidor y cliente sería un hydration mismatch. El efecto
  // resuelve el skip nada más montar.
  const [state, setState] = useState<MeProfileState>("loading");
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    if (skip) {
      // Corrección R3 (2026-12-02): limpiar el error previo al pasar a
      // skip, para que un fallo viejo no quede visible tras el cambio.
      setError(null);
      setState("ready");
      return;
    }
    setState("loading");
    setError(null);
    api
      .me()
      .then((m) => {
        if (!isCancelled()) {
          setMe(m);
          setState("ready");
        }
      })
      .catch((e) => {
        if (!isCancelled()) {
          setMe(null);
          setError(e);
          setState("error");
        }
      });
  }, [skip, isCancelled]);

  useEffect(() => {
    load();
  }, [load]);

  return { me, state, error, isAdmin: !!me?.is_admin, retry: load };
}
