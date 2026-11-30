// Ayudante "¿No sabés cuál elegir?" (2026-11-30): 3 preguntas, cada
// respuesta suma un punto a una ruta; recomienda la de más puntos.
// Solo cliente, sin backend. Vive en /estudiar/rutas, encima de la lista.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import {
  recommendRoadmap,
  roadmapBySlug,
  type HelperChoice,
} from "../lib/roadmaps";

const OPTIONS: HelperChoice[] = [
  "emprendedor-digital",
  "inversor-cripto",
  "creador-contenido-ia",
];

export function RoadmapHelper() {
  const { t } = useLanguage();
  const r = t.roadmaps;
  const [answers, setAnswers] = useState<(HelperChoice | null)[]>([null, null, null]);
  const [recommended, setRecommended] = useState<HelperChoice | null>(null);

  const questions = [
    { q: r.helperQ1, opts: [r.helperQ1_o1, r.helperQ1_o2, r.helperQ1_o3] },
    { q: r.helperQ2, opts: [r.helperQ2_o1, r.helperQ2_o2, r.helperQ2_o3] },
    { q: r.helperQ3, opts: [r.helperQ3_o1, r.helperQ3_o2, r.helperQ3_o3] },
  ];

  const allAnswered = answers.every((a) => a !== null);
  const picked = recommended ? roadmapBySlug(recommended) : undefined;

  const pick = (qi: number, choice: HelperChoice) => {
    setAnswers((prev) => prev.map((a, i) => (i === qi ? choice : a)));
    setRecommended(null);
  };

  const showResult = () => {
    if (!allAnswered) return;
    setRecommended(recommendRoadmap(answers as HelperChoice[]));
  };

  const reset = () => {
    setAnswers([null, null, null]);
    setRecommended(null);
  };

  const optBtn = (selected: boolean) =>
    selected
      ? "min-h-[44px] rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      : "min-h-[44px] rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

  return (
    <section
      aria-label={r.helperTitle}
      className="rounded-2xl border-2 border-sky-500/60 bg-sky-500/10 px-4 py-4 sm:px-5"
    >
      <h2 className="text-base font-bold text-zinc-100">{r.helperTitle}</h2>
      <p className="mt-1 text-sm leading-relaxed text-zinc-300">{r.helperIntro}</p>

      {picked ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-zinc-300">
            {r.helperResult}{" "}
            <span className="font-bold text-zinc-100">{r[picked.titleKey]}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/estudiar/rutas/${picked.slug}`}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {r.helperStart}
            </Link>
            <button type="button" onClick={reset} className={optBtn(false)}>
              {r.helperRetake}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {questions.map((item, qi) => (
            <fieldset key={item.q}>
              <legend className="text-sm font-semibold text-zinc-100">{item.q}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.opts.map((label, oi) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={answers[qi] === OPTIONS[oi]}
                    onClick={() => pick(qi, OPTIONS[oi])}
                    className={optBtn(answers[qi] === OPTIONS[oi])}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            onClick={showResult}
            disabled={!allAnswered}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
          >
            {r.helperCta}
          </button>
        </div>
      )}
    </section>
  );
}
