// Detalle de ruta (2026-11-30): resultados, conteos, pasos ordenados con
// desbloqueo secuencial, proyecto final y certificado. Progreso en
// localStorage (amable con invitados). La ruta en preparación muestra su
// esquema planeado sin conteos, sin proyecto y sin botón de empezar.
"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ModuleShell } from "../../../../components/ModuleShell";
import { useLanguage } from "../../../../lib/i18n";
import {
  isProjectUnlocked,
  isRoadmapComplete,
  isStepDone,
  isStepUnlocked,
  roadmapBySlug,
  roadmapCounts,
} from "../../../../lib/roadmaps";
import { useRoadmapProgress } from "../../../../lib/useRoadmapProgress";

export default function RutaDetailPage() {
  const { t, lang } = useLanguage();
  const r = t.roadmaps;
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const roadmap = slug ? roadmapBySlug(slug) : undefined;
  const { progress, loaded, toggleStep, toggleProject, reset } = useRoadmapProgress(slug ?? "");

  if (!roadmap) notFound();

  const counts = roadmapCounts(roadmap);
  const doneSteps = progress.steps.length;
  const projectUnlocked = isProjectUnlocked(roadmap, progress);
  const complete = isRoadmapComplete(roadmap, progress);
  const completedDate = progress.completedAt
    ? new Date(`${progress.completedAt}T00:00:00`).toLocaleDateString(
        lang === "en" ? "en-US" : "es-ES",
        { dateStyle: "long" },
      )
    : "";

  const kindLabel = (kind: string) =>
    kind === "practica" ? r.stepKindPractica : kind === "planeado" ? r.stepKindPlaneado : r.stepKindLectura;

  return (
    <ModuleShell moduleTitle={r[roadmap.titleKey]} subtitle={r[roadmap.subtitleKey]}>
      <div className="space-y-4">
        {roadmap.slug === "inversor-cripto" && (
          <p role="note" className="rounded-xl border border-amber-500/60 bg-amber-500/10 px-4 py-3 text-sm font-semibold leading-relaxed text-amber-200">
            {r.simNote}
          </p>
        )}

        {roadmap.outcomeKeys.length > 0 && (
          <section aria-label={r.outcomesTitle} className="rounded-2xl border border-zinc-700 bg-zinc-900/70 px-4 py-4">
            <h2 className="text-base font-bold text-slate-100">{r.outcomesTitle}</h2>
            <ul className="mt-2 space-y-1">
              {roadmap.outcomeKeys.map((key) => (
                <li key={key} className="flex gap-2 text-sm leading-relaxed text-slate-300">
                  <span aria-hidden="true" className="text-emerald-400">✓</span>
                  {r[key]}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-sm leading-relaxed text-slate-300">
          {r.stackTitle}: {r[roadmap.stackKey]}
        </p>

        {counts && (
          <section aria-label={r.practiceTitle} className="flex flex-wrap gap-2">
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              {r.countModules.replace("{n}", String(counts.modulos))}
            </span>
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              {r.countPractices.replace("{n}", String(counts.practicas))}
            </span>
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              {r.countProjects}
            </span>
          </section>
        )}

        {!roadmap.comingSoon && loaded && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3">
            <p className="text-sm font-semibold text-slate-200">
              {r.progressLabel}:{" "}
              {r.progressSteps.replace("{hechos}", String(doneSteps)).replace("{total}", String(roadmap.steps.length))}
            </p>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(r.confirmReset)) reset();
              }}
              className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {r.resetProgress}
            </button>
          </div>
        )}

        <section aria-label={r.stepsTitle} className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">{r.stepsTitle}</h2>
          <ol className="space-y-2">
            {roadmap.steps.map((step, i) => {
              const unlocked = roadmap.comingSoon || isStepUnlocked(roadmap, i, progress);
              const done = isStepDone(step.id, progress);
              return (
                <li
                  key={step.id}
                  className={`rounded-xl border px-4 py-3 ${
                    unlocked ? "border-zinc-700 bg-zinc-900/70" : "border-zinc-800 bg-zinc-900/40 opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        done ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-800 text-slate-300"
                      }`}
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-100">
                        {r[step.titleKey]}{" "}
                        <span className="ml-1 rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-slate-400">
                          {kindLabel(step.kind)}
                        </span>
                        {done && (
                          <span className="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                            {r.stepDone}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{r[step.descKey]}</p>
                      {!unlocked && (
                        <p className="mt-1 text-xs text-slate-400">{r.stepLocked}</p>
                      )}
                      {unlocked && !roadmap.comingSoon && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {step.href && (
                            <Link
                              href={step.href}
                              className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                            >
                              {r.stepOpen} →
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleStep(step.id)}
                            aria-pressed={done}
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                          >
                            {done ? r.markUndone : r.markDone}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {roadmap.project && (
          <section aria-label={r.projectTitle} className="rounded-2xl border-2 border-sky-500/60 bg-sky-500/10 px-4 py-4">
            <h2 className="text-base font-bold text-slate-100">{r.projectTitle}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-100">{r[roadmap.project.titleKey]}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{r[roadmap.project.descKey]}</p>
            {projectUnlocked ? (
              <>
                <ul className="mt-3 space-y-1">
                  {roadmap.project.checklistKeys.map((key) => (
                    <li key={key} className="flex gap-2 text-sm leading-relaxed text-slate-300">
                      <span aria-hidden="true" className="text-sky-400">☐</span>
                      {r[key]}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={toggleProject}
                  aria-pressed={progress.project}
                  className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  {progress.project ? r.markProjectUndone : r.markProjectDone}
                </button>
                {progress.project && (
                  <p className="mt-2 text-sm font-semibold text-emerald-300">{r.projectDone}</p>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-400">{r.projectLocked}</p>
            )}
          </section>
        )}

        {complete && (
          <section aria-label={r.certTitle} className="rounded-2xl border-2 border-emerald-500/60 bg-emerald-500/10 px-4 py-4 text-center">
            <h2 className="text-base font-bold text-slate-100">{r.certTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {r.certBody.replace("{ruta}", r[roadmap.titleKey])}
            </p>
            <p className="mt-1 text-sm text-slate-300">{r.certDate.replace("{fecha}", completedDate)}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{r.certNote}</p>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {r.certPrint}
            </button>
          </section>
        )}

        {roadmap.faq.length > 0 && (
          <section aria-label={r.faqTitle} className="space-y-2">
            <h2 className="text-base font-bold text-slate-100">{r.faqTitle}</h2>
            {roadmap.faq.map((item) => (
              <details key={item.qKey} className="rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60">
                  {r[item.qKey]}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{r[item.aKey]}</p>
              </details>
            ))}
          </section>
        )}

        {!roadmap.comingSoon && (
          <div className="rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3">
            <p className="text-sm leading-relaxed text-slate-300">{r.planNote}</p>
            <Link
              href="/planes"
              className="mt-2 inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {r.planCta} →
            </Link>
          </div>
        )}

        <Link
          href="/estudiar/rutas"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sky-400 hover:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60"
        >
          ← {r.backToRutas}
        </Link>
      </div>
    </ModuleShell>
  );
}
