"use client";

// Tabla comparativa de planes (2026-11-12): solo presencia de funciones
// (✓/—), sin límites — t.planes no declara ningún límite. DERIVADA por
// código de PLAN_FEATURE_KEYS (PlanesPanel, fuente única): cada nivel
// acumula el anterior, así que la tabla nunca se desincroniza de las
// tarjetas. <table> real con <th scope> y etiquetas accesibles.
import { useLanguage } from "../lib/i18n";
import { Check } from "./PlanesPanel";
import { PLAN_CARD_IDS, PLAN_FEATURE_KEYS } from "../lib/planes";

export function PlanesCompare() {
  const { t } = useLanguage();
  const l = t.landing;
  const p = t.planes;

  const planNames = [p.nameEsencial, p.nameCrecimiento, p.nameTotal];
  // Unión de las 14 funciones, en el orden Esencial → Crecimiento → Total.
  const allKeys = PLAN_FEATURE_KEYS.flat();
  // Por plan: conjunto acumulado de claves (Esencial; Esencial+Crecimiento; todo).
  const includedByPlan: Set<string>[] = PLAN_FEATURE_KEYS.map((_, i) =>
    new Set(PLAN_FEATURE_KEYS.slice(0, i + 1).flat()),
  );

  return (
    <div className="mt-8">
      <h3 className="text-lg font-bold text-slate-50">{l.compareTitle}</h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-400">{l.compareIntro}</p>
      {/* 3.3 (2026-11-26): scroll horizontal con indicador visual
          (.fintech-scroll-x desvanece el borde derecho) y región
          enfocable por teclado (tabIndex 0 + role region): en móvil
          la tabla (min-w 560 px) no cabe y se desplaza; el resto de
          tablas de la plataforma colapsa a tarjetas en móvil.
          `relative` (estética 2026-12-03): el blur retirado hacía de
          containing block de los `sr-only` absolutos de la tabla; sin
          él, un span a x≈505 ensanchaba el documento a 505 px en
          móvil. `relative` restaura el recorte sin devolver el blur. */}
      <div
        className="fintech-scroll-x relative mt-4 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03]"
        tabIndex={0}
        role="region"
        aria-label={l.compareTitle}
      >
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <caption className="sr-only">{l.compareTitle}</caption>
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.04]">
              <th scope="col" className="px-4 py-3 text-left font-semibold text-slate-200">
                {l.compareFeatureCol}
              </th>
              {planNames.map((name, i) => (
                <th key={name} scope="col" className="px-4 py-3 text-center font-semibold text-slate-200">
                  <a
                    href={`#${PLAN_CARD_IDS[i]}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded px-1 py-1 text-slate-100 hover:text-emerald-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                  >
                    {name}
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allKeys.map((key) => (
              <tr key={key} className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02]">
                <th scope="row" className="px-4 py-3 text-left font-medium text-slate-200">
                  {p[key]}
                </th>
                {includedByPlan.map((included, i) => (
                  <td key={planNames[i]} className="px-4 py-3 text-center">
                    {included.has(key) ? (
                      <span className="inline-flex items-center justify-center gap-1.5 text-emerald-400">
                        <Check />
                        <span className="sr-only">{l.compareYes}</span>
                        <span aria-hidden="true" className="text-xs font-semibold text-slate-400">
                          {l.compareYes}
                        </span>
                      </span>
                    ) : (
                      <span>
                        <span aria-hidden="true" className="text-zinc-400">—</span>
                        <span className="sr-only">{l.compareNo}</span>
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
