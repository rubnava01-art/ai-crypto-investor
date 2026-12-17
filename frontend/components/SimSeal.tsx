"use client";

import { useLanguage } from "../lib/i18n";

/** Sello de confianza (preparación Instagram/ManyChat, 2026-12-17):
 * "Entorno de simulación · Educativo" visible en las superficies de
 * inversión y en las landings de captación. Dorado de marca sobre
 * azul marino profundo; el texto es el mismo en todo el sitio
 * (landing.simSeal) y nunca promete rendimientos: es la etiqueta
 * honesta de que invertir aquí es práctica sin dinero real. */
export function SimSeal({ className = "" }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-fintech-gold/50 bg-fintech-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-fintech-gold-soft ${className}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-fintech-gold" />
      {t.landing.simSeal}
    </span>
  );
}
