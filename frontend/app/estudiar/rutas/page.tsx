// Rutas de aprendizaje: lista + ayudante (2026-11-30). Las tarjetas
// muestran conteos derivados de los pasos enlazados; la ruta en
// preparación no muestra conteos ni botón de empezar. El progreso por
// ruta se lee de localStorage (amable con invitados).
"use client";

import Link from "next/link";
import { ModuleShell } from "../../../components/ModuleShell";
import { RoadmapHelper } from "../../../components/RoadmapHelper";
import { useLanguage } from "../../../lib/i18n";
import { ROADMAPS, roadmapCounts } from "../../../lib/roadmaps";
import { useAllRoadmapProgress } from "../../../lib/useRoadmapProgress";

export default function RutasPage() {
  const { t } = useLanguage();
  const r = t.roadmaps;
  const allProgress = useAllRoadmapProgress();

  return (
    <ModuleShell moduleTitle={r.pageTitle} subtitle={r.pageSubtitle}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-zinc-300">{r.listIntro}</p>
        <RoadmapHelper />
        <div className="grid gap-3 md:grid-cols-2">
          {ROADMAPS.map((roadmap) => {
            const counts = roadmapCounts(roadmap);
            const progress = allProgress[roadmap.slug];
            const doneSteps = progress ? progress.steps.length : 0;
            const complete = !!progress?.project;
            const cta = roadmap.comingSoon
              ? r.cardView
              : complete
                ? r.cardView
                : doneSteps > 0
                  ? r.cardContinue
                  : r.cardStart;
            return (
              <article
                key={roadmap.slug}
                className="flex flex-col gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/70 px-4 py-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-zinc-100">{r[roadmap.titleKey]}</h2>
                  {roadmap.comingSoon && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                      {r.cardComingSoon}
                    </span>
                  )}
                  {complete && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                      {r.cardComplete}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-zinc-300">{r[roadmap.subtitleKey]}</p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {r.stackTitle}: {r[roadmap.stackKey]}
                </p>
                {counts ? (
                  <p className="text-sm font-semibold text-sky-400">
                    {r.cardSteps.replace("{n}", String(counts.modulos))}
                    {" · "}
                    {r.cardPractices.replace("{n}", String(counts.practicas))}
                    {" · "}
                    {r.cardProject}
                  </p>
                ) : (
                  <p className="text-sm text-zinc-400">{r.cardComingSoonNote}</p>
                )}
                {!roadmap.comingSoon && doneSteps > 0 && (
                  <p className="text-xs font-semibold text-zinc-300">
                    {r.cardProgress
                      .replace("{hechos}", String(doneSteps))
                      .replace("{total}", String(roadmap.steps.length))}
                  </p>
                )}
                <div className="mt-auto pt-1">
                  <Link
                    href={`/estudiar/rutas/${roadmap.slug}`}
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    {cta} →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <div className="rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3">
          <p className="text-sm leading-relaxed text-zinc-300">{r.planNote}</p>
          <Link
            href="/planes"
            className="mt-2 inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {r.planCta} →
          </Link>
        </div>
        <Link
          href="/estudiar"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sky-400 hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60"
        >
          ← {r.backToEstudiar}
        </Link>
      </div>
    </ModuleShell>
  );
}
