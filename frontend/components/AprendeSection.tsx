"use client";

// Sección pública «Aprende gratis» (lote D, 2026-12-16): reúne el
// conocimiento básico gratuito que ya existe en 3 rutas cortas
// (Dinero sin humo, Vende mejor, Crea contenido). Sin registro para
// leer ni usar: cada pieza enlaza a su herramienta real de acceso
// libre. Cierre honesto con los dos caminos de precio (pago único
// vs plan mensual), sin prometer ingresos. Contenido estático: no
// lee el token ni dispara llamadas autenticadas.
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { APRENDE_ROUTES } from "../lib/aprende";
import { HERRAMIENTAS, type HerramientaId } from "../lib/herramientas";

export function AprendeSection({ headingLevel = "h2" }: { headingLevel?: "h1" | "h2" } = {}) {
  const { t } = useLanguage();
  const a = t.aprende;
  const h = t.herramientas;

  // Títulos reales de las herramientas libres usadas (mismas fuentes
  // que HerramientasSection; explícitos, sin acceso dinámico).
  const toolTitles: Partial<Record<HerramientaId, string>> = {
    calculadora: t.clases.calcTitle,
    bitcoin: t.clases.btcTitle,
    puntoEquilibrio: h.puntoEquilibrioTitle,
    envios: t.envios.cardTitle,
    precioVenta: h.precioVentaTitle,
    whatsapp: h.whatsappTitle,
    descuento: h.descuentoTitle,
    contadorRedes: h.contadorRedesTitle,
    asesorPodcast: h.podcastTitle,
    mapaCalor: h.mapaCalorTitle,
  };
  const hrefFor = (toolId: HerramientaId) => HERRAMIENTAS.find((tool) => tool.id === toolId)?.href ?? "/herramientas";

  const Heading = headingLevel;
  return (
    <section id="aprende" aria-label={a.title} className="scroll-mt-20 border-t border-slate-800/80 py-14 sm:py-20">
      <Heading className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{a.title}</Heading>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{a.intro}</p>
      <p className="mt-3 inline-flex rounded-full bg-amber-400/15 px-3.5 py-1.5 text-sm font-bold text-amber-200">
        {a.noAccountBadge}
      </p>

      <div className="mt-10 space-y-10">
        {APRENDE_ROUTES.map((route, routeIdx) => (
          <section key={route.id} aria-label={a[route.titleKey as keyof typeof a] as string}>
            <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight text-slate-50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-extrabold tabular-nums text-[#0B0F19]">
                {routeIdx + 1}
              </span>
              {a[route.titleKey as keyof typeof a] as string}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              {a[route.descKey as keyof typeof a] as string}
            </p>
            <ol className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {route.pieces.map((piece, i) => {
                const title = piece.toolId
                  ? toolTitles[piece.toolId] ?? piece.toolId
                  : (a[piece.titleKey as keyof typeof a] as string);
                const href = piece.toolId ? hrefFor(piece.toolId) : piece.href ?? "/recursos";
                return (
                  <li key={`${route.id}-${i}`} className="fintech-card flex flex-col p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                      {a.stepLabel.replace("{n}", String(i + 1))}
                    </p>
                    <h3 className="mt-2 text-lg font-bold text-slate-50">{title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">
                      <span className="font-semibold text-slate-200">{a.learnIn5}:</span>{" "}
                      {a[piece.learnKey as keyof typeof a] as string}
                    </p>
                    <Link
                      href={href}
                      className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                    >
                      {a.openPiece}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      {/* Cierre honesto: dos caminos, sin promesas de ingresos. */}
      <div className="mt-12 rounded-xl border border-amber-400/30 bg-amber-400/[0.05] px-4 py-6 sm:px-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">{t.landing.twoPathsTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{a.closingDesc}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4">
            <h3 className="text-base font-bold text-amber-200">{t.landing.oneTimeTitle}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.landing.oneTimeDesc}</p>
            <Link href="/tienda/diplomado-inteligencia-artificial" className="mt-3 inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
              {t.landing.oneTimeCta}
            </Link>
          </article>
          <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="text-base font-bold text-slate-50">{t.landing.monthlyTitle}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{t.landing.monthlyDesc}</p>
            <Link href="/planes" className="mt-3 inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-blue-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60">
              {t.landing.priceStripCta}
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
