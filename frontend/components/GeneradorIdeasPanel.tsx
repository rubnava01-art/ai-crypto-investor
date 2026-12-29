"use client";

// Generador de ideas de app (2026-12-28): cuestionario corto ->
// 3 ideas puntuadas + recomendada + misión de hoy y plan de 7 días.
// 100 % navegador (lib/generadorIdeas.ts), textos t.generadorIdeas.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import {
  generarIdeas, INTERESES, HABILIDADES, MISIONES,
  type Interes, type Habilidad,
} from "../lib/generadorIdeas";
import { inputClass } from "./herramientasUi";

export function GeneradorIdeasPanel() {
  const { t } = useLanguage();
  const e = t.generadorIdeas;
  const [horas, setHoras] = useState(5);
  const [interes, setInteres] = useState<Interes>("negocios");
  const [habilidad, setHabilidad] = useState<Habilidad>("ventas");
  const [codigo, setCodigo] = useState(false);
  const [presupuesto, setPresupuesto] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [hechas, setHechas] = useState<boolean[]>(Array(7).fill(false));

  const ideas = useMemo(
    () => generarIdeas({ horasSemana: horas, interes, habilidad, sabeCodigo: codigo, presupuesto }),
    [horas, interes, habilidad, codigo, presupuesto],
  );
  const activa = ideas.find((i) => i.id === elegida) ?? ideas[0];
  const hoy = hechas.findIndex((h) => !h);

  const chip = (activo: boolean) =>
    `min-h-11 rounded-full border px-4 py-2 text-sm font-medium ${activo ? "border-amber-300 bg-amber-300/15 text-amber-100" : "border-slate-600 text-slate-200"}`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold">{e.formTitle}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.formDesc}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm">{e.horasLabel}
            <input type="number" min={1} max={40} value={horas} onChange={(ev) => setHoras(Math.max(1, Number(ev.target.value) || 1))} className={`${inputClass} mt-1 w-full`} />
          </label>
          <label className="text-sm">{e.presupuestoLabel}
            <input type="number" min={0} value={presupuesto} onChange={(ev) => setPresupuesto(Math.max(0, Number(ev.target.value) || 0))} className={`${inputClass} mt-1 w-full`} />
          </label>
        </div>
        <p className="mt-4 text-sm font-medium">{e.interesLabel}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {INTERESES.map((i) => (
            <button key={i} type="button" aria-pressed={interes === i} onClick={() => { setInteres(i); setElegida(null); }} className={chip(interes === i)}>{e[`interes_${i}`]}</button>
          ))}
        </div>
        <p className="mt-4 text-sm font-medium">{e.habilidadLabel}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {HABILIDADES.map((h) => (
            <button key={h} type="button" aria-pressed={habilidad === h} onClick={() => { setHabilidad(h); setElegida(null); }} className={chip(habilidad === h)}>{e[`habilidad_${h}`]}</button>
          ))}
        </div>
        <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={codigo} onChange={(ev) => setCodigo(ev.target.checked)} className="h-5 w-5" />
          {e.codigoLabel}
        </label>
      </section>

      <section aria-live="polite">
        <h2 className="text-lg font-semibold">{e.ideasTitle}</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {ideas.map((idea, idx) => (
            <article key={idea.id} className={`rounded-2xl border p-5 ${activa.id === idea.id ? "border-amber-300 bg-amber-300/10" : "border-slate-700/70 bg-slate-900/60"}`}>
              {idx === 0 && <p className="text-xs font-bold uppercase tracking-wide text-amber-200">{e.recomendada}</p>}
              <h3 className="mt-1 font-semibold">{e[`idea_${idea.id}Title`]}</h3>
              <p className="mt-2 text-sm text-slate-300"><strong>{e.paraQuien}:</strong> {e[`idea_${idea.id}Aud`]}</p>
              <p className="mt-2 text-sm text-slate-300"><strong>{e.comoGana}:</strong> {e[`idea_${idea.id}Money`]}</p>
              <p className="mt-2 text-sm text-slate-300">{e.encaje}: {idea.score}/100 · {e.dificultad}: {e[`dificultad${idea.dificultad}`]}</p>
              <button type="button" onClick={() => setElegida(idea.id)} className="fintech-btn fintech-btn-primary mt-4 min-h-11 px-4 py-2.5 text-sm font-semibold">{e.elegirCta}</button>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold">{e.misionesTitle}: {e[`idea_${activa.id}Title`]}</h2>
        <p className="mt-1 text-sm text-slate-300">{e.misionesDesc}</p>
        <ol className="mt-4 space-y-3">
          {MISIONES.map((m, i) => (
            <li key={m.clave} className={`flex items-start gap-3 rounded-xl border p-3 ${i === hoy ? "border-amber-300/70" : "border-slate-700/60"}`}>
              <input type="checkbox" checked={hechas[i]} aria-label={`${e.dia} ${i + 1}`}
                onChange={(ev) => setHechas(hechas.map((h, j) => (j === i ? ev.target.checked : h)))} className="mt-1 h-5 w-5" />
              <span className="text-sm">
                <strong>{e.dia} {i + 1}{i === hoy ? ` · ${e.hoy}` : ""}</strong> ({m.minutos} min) — {e[m.clave]}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-slate-300">{e.descargo}</p>
        <Link href="/registro" className="fintech-btn fintech-btn-primary mt-4 inline-flex min-h-11 items-center px-4 py-2.5 text-sm font-semibold">{e.registroCta}</Link>
      </section>
    </div>
  );
}
