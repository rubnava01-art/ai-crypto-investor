"use client";

// Panel público de la calculadora de interés compuesto (2026-12-15,
// home breve de Rubén): la calculadora que antes vivía en el héroe
// de la home tiene ahora su página pública
// /herramientas/calculadora-interes-compuesto. Reutiliza
// <CompoundCalculator /> tal cual (100 % navegador, cero red, cero
// auth, con su aviso de ejemplo hipotético); aquí solo va el marco:
// la nota de simulación y los CTA de registro y de vuelta al
// catálogo. La misma calculadora sigue dentro de Clases
// (/estudiar#herramienta-calculadora) para quien ya tiene cuenta.
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { CompoundCalculator } from "./CompoundCalculator";

export function CalculadoraInteresPanel() {
  const { t } = useLanguage();
  const l = t.landing;
  const h = t.herramientas;
  return (
    <div className="fintech-card fintech-glass p-5 sm:p-6">
      <CompoundCalculator idPrefix="public-calc" />
      <p className="mt-5 text-sm font-medium leading-relaxed text-amber-400">
        {l.simNote}{" "}
        <span className="font-bold">{l.heroSimBadge}</span>
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/login?mode=register"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors duration-200 hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        >
          {l.ctaStartFree}
        </Link>
        <Link
          href="/herramientas"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        >
          {h.calculadoraPageToolsCta}
        </Link>
      </div>
    </div>
  );
}
