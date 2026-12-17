"use client";

import { useLanguage } from "../lib/i18n";
import { PublicNav } from "./PublicNav";
import { Footer } from "./Footer";
import { SkipLink } from "./ui";
import { PlanesPanel } from "./PlanesPanel";
import { PlanesCompare } from "./PlanesCompare";

/** Página pública de precios (Fase 4 mejoras-v1, tarea 2): /planes ya
 * no pasa por ModuleShell (que redirige a /login sin token) sino por
 * este shell público — PublicNav + contenido + Footer, igual que la
 * landing. Sin llamadas autenticadas: PlanesPanel y PlanesCompare solo
 * leen t.planes (una sola fuente: Esencial $19, Crecimiento $49,
 * Negocio Total $99, 14 días gratis). Cada tarjeta enlaza a registro
 * con el plan elegido (/login?mode=register&plan=<clave>). Importación
 * directa (sin lazy): aquí los planes SON el contenido, no están bajo
 * el pliegue como en la landing. */
export function PlanesPublic() {
  const { t } = useLanguage();
  const p = t.planes;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 outline-none sm:px-6 sm:py-10">
        <SkipLink label={t.shell.skipLink} />
        <header className="mb-6 sm:mb-8">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            {t.header.brand}
          </p>
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{p.title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {p.subtitle}
          </p>
        </header>
        {/* Dos caminos con nombre propio (lote D, 2026-12-16): pago
            único para aprender (es tuyo) y plan mensual para el
            sistema completo, sin cobro automático. */}
        <section aria-label={t.landing.twoPathsTitle} className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4">
            <h2 className="text-base font-bold text-amber-200">{t.landing.oneTimeTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.landing.oneTimeDesc}</p>
            <a href="/tienda/diplomado-inteligencia-artificial" className="mt-3 inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
              {t.landing.oneTimeCta}
            </a>
          </article>
          <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="text-base font-bold text-slate-50">{t.landing.monthlyTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.landing.monthlyDesc}</p>
          </article>
        </section>
        <PlanesPanel />
        {/* Lote C: la tabla comparativa repite las tarjetas; va en
            acordeón «Comparar en detalle» sin perder contenido. */}
        <details className="fintech-card mt-8 p-5 sm:p-6">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-lg font-bold text-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60">
            {p.compareToggle}
          </summary>
          <PlanesCompare />
        </details>
      </main>
      <Footer />
    </div>
  );
}
