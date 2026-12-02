"use client";

import { useLanguage } from "../lib/i18n";
import { Skeleton } from "../components/Skeleton";

// Esqueleto de ruta neutro y genérico (2026-12-02, F11): la raíz no
// sabe qué página viene, así que no dibuja la forma del dashboard
// (antes: HeroSkeleton + 4 MetricCardSkeleton + 2 bloques, un
// dashboard fantasma también en /login, /planes o /herramientas). El
// dashboard lleva su propio esqueleto en DashboardPage (rama !checked)
// y en RootGate (DashboardSkeleton); aquí solo unas barras neutras.
// Un solo role="status" en el contenedor (F16): los bloques internos
// son decorativos y no se anuncian uno por uno.
export default function Loading() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6 sm:py-8" role="status" aria-label={t.misc.loadingAria}>
      <Skeleton decorative className="h-8 w-56" />
      <Skeleton decorative className="h-4 w-full max-w-md" />
      <Skeleton decorative className="h-40 w-full rounded-xl" />
    </div>
  );
}
