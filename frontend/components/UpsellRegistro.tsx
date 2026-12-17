"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getToken, isGuest } from "../lib/api";
import { HERRAMIENTAS_COUNT } from "../lib/herramientas-count";
import { useLanguage } from "../lib/i18n";
import { dismissUpsell, isUpsellDismissed, shouldShowUpsell } from "../lib/upsell";
import { utmForRegister, utmToQuery } from "../lib/utm";

/** Invitación contextual a crear cuenta (preparación
 * Instagram/ManyChat, 2026-12-17).
 *
 * Aparece bajo el resultado de una herramienta libre cuando la
 * persona no tiene cuenta registrada (visitante o invitado de 15
 * min). Honesta y cerrable: la herramienta ya funcionó sin cuenta y
 * sigue funcionando; la cuenta solo desbloquea el resto y guarda el
 * avance. El CTA va a /registro con `next` de vuelta a esta
 * herramienta y los UTM de captación propagados. */
export function UpsellRegistro({
  toolId,
  ready,
  nextPath,
}: {
  toolId: string;
  ready: boolean;
  nextPath: string;
}) {
  const { t } = useLanguage();
  const u = t.upsell;
  const [dismissed, setDismissed] = useState(true);
  const [hasAccount, setHasAccount] = useState(true);
  const [href, setHref] = useState("/registro");

  useEffect(() => {
    setDismissed(isUpsellDismissed(toolId));
    setHasAccount(Boolean(getToken()) && !isGuest());
    const query = new URLSearchParams(utmToQuery(utmForRegister()));
    query.set("next", nextPath);
    setHref(`/registro?${query.toString()}`);
  }, [toolId, nextPath]);

  if (!shouldShowUpsell({ ready, hasAccount, dismissed })) return null;

  return (
    <aside
      aria-label={u.aria}
      className="mt-5 rounded-2xl border border-fintech-gold/35 bg-fintech-gold/[0.06] p-4 sm:p-5"
    >
      <p className="text-[15px] font-bold text-slate-50">{u.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">
        {u.body.replace("{n}", String(HERRAMIENTAS_COUNT))}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link
          href={href}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-fintech-gold px-5 py-2.5 text-sm font-extrabold text-[#030712] transition hover:bg-fintech-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/70"
        >
          {u.cta}
        </Link>
        <button
          type="button"
          onClick={() => {
            dismissUpsell(toolId);
            setDismissed(true);
          }}
          className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-slate-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/60"
        >
          {u.dismiss}
        </button>
      </div>
    </aside>
  );
}
