"use client";

import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { ShareButtons } from "./ShareButtons";

/** Manuales section, FIRST in Study and visually highlighted (sky accent,
 * the Study family color). Links to the four manual pages; it adds no
 * top-level nav entry — the manuals live under /estudiar/. */
export function ManualesPanel() {
  const { t } = useLanguage();
  const m = t.manuales;
  const cards = [
    { href: "/estudiar/manual-plataforma", title: m.cardPlataformaTitle, desc: m.cardPlataformaDesc, aria: m.cardPlataformaAria },
    { href: "/estudiar/manual-invertir", title: m.cardInvertirTitle, desc: m.cardInvertirDesc, aria: m.cardInvertirAria },
    { href: "/estudiar/manual-negocio", title: m.cardNegocioTitle, desc: m.cardNegocioDesc, aria: m.cardNegocioAria },
    { href: "/estudiar/manual-influencer", title: m.cardInfluencerTitle, desc: m.cardInfluencerDesc, aria: m.cardInfluencerAria },
  ];
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <section aria-label={m.sectionTitle} className="rounded-2xl border-2 border-sky-500/60 bg-sky-500/10 px-4 py-4 shadow-lg shadow-sky-950/40 sm:px-5">
      {/* Contador (2026-11-28): mismo patrón de badge que el resto de
        paneles de Estudiar (Academia, Clases); son 4 guías fijas. */}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-extrabold tracking-tight text-zinc-100">{m.sectionTitle}</h2>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
          {m.manualesCount.replace("{n}", String(cards.length))}
        </span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-zinc-300">{m.sectionIntro}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <article
            key={c.href}
            className="flex flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900/70 transition-colors hover:border-sky-500"
          >
            {/* Barra superior de acento: jerarquía más fuerte (2026-12-09). */}
            <div aria-hidden="true" className="h-1.5 bg-sky-500/80" />
            <Link
              href={c.href}
              aria-label={c.aria}
              className="flex flex-1 flex-col justify-center gap-1 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500/60"
            >
              <span className="text-base font-bold leading-snug text-zinc-100">{c.title}</span>
              <span className="text-xs leading-relaxed text-zinc-400">{c.desc}</span>
              <span aria-hidden="true" className="mt-1 text-xs font-bold text-sky-400">→</span>
            </Link>
            <div className="border-t border-zinc-800 px-3 py-2">
              <ShareButtons url={`${origin}${c.href}`} title={c.title} compact />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
