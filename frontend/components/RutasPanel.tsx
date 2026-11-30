// Rutas de aprendizaje, 6ª sección de Estudiar (2026-11-30): teaser con
// las 4 rutas y enlace a /estudiar/rutas. Mismo patrón visual que
// ManualesPanel (borde sky, familia Estudiar). Los conteos se derivan de
// los pasos enlazados; la ruta en preparación no muestra conteos.
"use client";

import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { ROADMAPS, roadmapCounts } from "../lib/roadmaps";

export function RutasPanel() {
  const { t } = useLanguage();
  const r = t.roadmaps;
  return (
    <section aria-label={r.panelTitle} className="rounded-2xl border-2 border-sky-500/60 bg-sky-500/10 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-bold text-zinc-100">{r.panelTitle}</h2>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-zinc-300">{r.panelIntro}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {ROADMAPS.map((roadmap) => {
          const counts = roadmapCounts(roadmap);
          return (
            <Link
              key={roadmap.slug}
              href={`/estudiar/rutas/${roadmap.slug}`}
              className="flex min-h-[44px] flex-col justify-center gap-0.5 rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3 transition-colors hover:border-sky-500 hover:bg-zinc-800 active:bg-zinc-700 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60"
            >
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-100">
                {r[roadmap.titleKey]}
                {roadmap.comingSoon && (
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    {r.cardComingSoon}
                  </span>
                )}
              </span>
              <span className="text-xs leading-relaxed text-zinc-400">{r[roadmap.subtitleKey]}</span>
              {counts && (
                <span className="mt-1 text-xs font-semibold text-sky-400">
                  {r.cardSteps.replace("{n}", String(counts.modulos))}
                  {" · "}
                  {r.cardPractices.replace("{n}", String(counts.practicas))}
                  {" · "}
                  {r.cardProject}
                </span>
              )}
            </Link>
          );
        })}
      </div>
      <div className="mt-4">
        <Link
          href="/estudiar/rutas"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          {r.panelCta} →
        </Link>
      </div>
    </section>
  );
}
