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
//
// Upsell contextual (2026-12-17): el CTA fijo de registro se
// sustituye por la invitación tras el primer resultado real
// (onUsed), cerrable y solo sin cuenta — mismo patrón que el resto
// de herramientas libres. El sello de simulación queda visible
// junto a la nota.
import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { CompoundCalculator } from "./CompoundCalculator";
import { SimSeal } from "./SimSeal";
import { UpsellRegistro } from "./UpsellRegistro";

export function CalculadoraInteresPanel() {
  const { t } = useLanguage();
  const l = t.landing;
  const h = t.herramientas;
  const [used, setUsed] = useState(false);
  return (
    <div className="fintech-card fintech-glass p-5 sm:p-6">
      <CompoundCalculator idPrefix="public-calc" onUsed={() => setUsed(true)} />
      <p className="mt-5 text-sm font-medium leading-relaxed text-amber-400">
        {l.simNote}
      </p>
      <div className="mt-3">
        <SimSeal />
      </div>
      <UpsellRegistro
        toolId="calculadora-interes-compuesto"
        ready={used}
        nextPath="/herramientas/calculadora-interes-compuesto"
      />
      <div className="mt-5 flex flex-wrap gap-3">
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
