"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useLanguage } from "../lib/i18n";
import { MetricCardSkeleton, Skeleton } from "./Skeleton";

/** Puerta de la raíz (Fase 3 mejoras-v1, SEO; bienvenida inmediata
 * 2026-12-15): el primer pintado de / es SIEMPRE la bienvenida
 * pública (<Landing />: marca, titular y CTA en el HTML inicial,
 * también con cookie de sesión) y la sesión se confirma en segundo
 * plano tras hidratar.
 *
 * Antes (corrección QA H2 2026-11-25) el servidor decidía la cáscara
 * con la cookie `gpb_session` y, con sesión marcada, el primer render
 * era el skeleton del dashboard ("Cargando…"): en el iPhone de Rubén,
 * con la cookie presente o caducada, la raíz se quedaba en carga sin
 * contenido mientras hidrataba y se reconciliaba el token ("ahora no
 * sale nada", 2026-12-15). Ahora la bienvenida cubre esa
 * confirmación: nunca hay pantalla vacía. El precio aceptado es un
 * destello breve de bienvenida para quien ya tiene sesión, hasta que
 * el efecto confirma el token y cambia al dashboard.
 *
 * - Estado inicial: bienvenida (showDashboard=false), igual en
 *   servidor y cliente: sin hydration mismatch.
 * - Tras hidratar se reconcilia con el token real: con token de
 *   cuenta se cambia al dashboard (su skeleton solo aparece ya con
 *   la sesión confirmada, mientras carga el chunk); sin token se
 *   conserva la bienvenida; el invitado va a /inicio como antes. */
const DashboardPage = dynamic(() => import("./DashboardPage"), {
  ssr: false,
  loading: () => <DashboardSkeleton />,
});

function DashboardSkeleton() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Fase 3 mejoras-v1, tarea 6: el esqueleto solo, sin texto, dejaba
          la espera sin explicar nada hasta que el ColdStartNotice
          aparecía a los 5 s. Texto visible y honesto desde el segundo 0
          (sin prometer tiempos). Un solo role="status" en el contenedor
          (2026-12-02, F16): antes cada skeleton emitía el suyo y el
          lector anunciaba la carga 6 veces. */}
      <div role="status" aria-label={t.misc.loadingAria} className="space-y-4">
        <p className="text-sm text-zinc-400">{t.common.loading}</p>
        <Skeleton decorative className="h-8 w-48 rounded-lg" />
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <MetricCardSkeleton key={i} decorative />
          ))}
        </div>
        <Skeleton decorative className="h-40 w-full rounded-xl" />
        <Skeleton decorative className="h-40 w-full rounded-xl" />
      </div>
    </main>
  );
}

export function RootGate({ landing }: { landing: ReactNode }) {
  const router = useRouter();
  // Bienvenida primero, siempre: el estado inicial es la landing
  // (misma en servidor y cliente: sin mismatch), también con cookie
  // de sesión. La sesión se confirma tras hidratar, sin tapar la
  // pantalla con un "Cargando…" vacío.
  const [showDashboard, setShowDashboard] = useState(false);

  useEffect(() => {
    // Confirmación única tras hidratar, con el token real (la cookie
    // puede estar obsoleta: sesión cerrada en otra pestaña o cookie
    // caducada). Con token de cuenta se cambia al dashboard; sin
    // token se conserva la bienvenida; el invitado va a /inicio como
    // antes.
    // Master 2026-12-18: el cliente API llega diferido; la
    // bienvenida ya pintó y la confirmación de sesión espera al
    // chunk (mismo origen, cacheado) sin tapar la pantalla.
    let cancelled = false;
    import("../lib/api/client").then(({ getToken, isGuest }) => {
      if (cancelled) return;
      setShowDashboard(!!getToken() && !isGuest());
      if (getToken() && isGuest()) {
        router.replace("/inicio");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (showDashboard) {
    return <DashboardPage />;
  }
  return <>{landing}</>;
}
