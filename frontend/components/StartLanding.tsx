"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useLanguage } from "../lib/i18n";
import { HERRAMIENTAS_COUNT } from "../lib/herramientas-count";
import { utmForRegister, utmToQuery } from "../lib/utm";
import { PublicNav } from "./PublicNav";
import { Footer } from "./Footer";
import { SimSeal } from "./SimSeal";
import { SkipLink } from "./ui";

/** Landing /start para tráfico de Instagram/ManyChat (2026-12-17).
 *
 * Pensada para el navegador in-app de Instagram a 390 px: una sola
 * columna, un CTA principal grande, sin scroll horizontal y sin
 * depender de la API para pintar (todo el texto viene de i18n, el
 * HTML SSR ya trae el contenido). El CTA enlaza a /registro y
 * propaga los UTM de llegada (los de la URL o los first-touch de la
 * sesión) para que la captación quede guardada en la cuenta.
 *
 * Diseño editorial sobre la identidad vigente: azul marino profundo
 * (#030712) y negro mate ya son la base del sitio; el dorado entra
 * como acento de confianza (sello, filete, CTA) sin repintar la
 * marca cálida aprobada. */
export function StartLanding() {
  const { t } = useLanguage();
  const s = t.start;
  // El href nace limpio en el SSR y tras hidratar suma los UTM: el
  // primer pintado nunca espera al cliente para mostrar el CTA.
  const [registroHref, setRegistroHref] = useState("/registro");
  useEffect(() => {
    const query = utmToQuery(utmForRegister());
    if (query) setRegistroHref(`/registro?${query}`);
  }, []);

  // Iconos SVG en línea, trazo estilo Lucide (ISC, ver
  // THIRD-PARTY-NOTICES.md): 24×24, stroke 2, extremos redondos,
  // currentColor. Decorativos (aria-hidden): el título ya nombra
  // cada herramienta.
  const iconProps = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  } as const;
  const tools = [
    {
      title: s.toolPrecioTitle,
      desc: s.toolPrecioDesc,
      href: "/herramientas/precio-venta",
      icon: (
        <svg {...iconProps}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="11" x2="8.01" y2="11" />
          <line x1="12" y1="11" x2="12.01" y2="11" />
          <line x1="16" y1="11" x2="16.01" y2="11" />
          <line x1="8" y1="15" x2="8.01" y2="15" />
          <line x1="12" y1="15" x2="12.01" y2="15" />
          <line x1="16" y1="15" x2="16.01" y2="15" />
        </svg>
      ),
    },
    {
      title: s.toolEquilibrioTitle,
      desc: s.toolEquilibrioDesc,
      href: "/herramientas/punto-equilibrio",
      icon: (
        <svg {...iconProps}>
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M5 7l-2.5 6a3.5 3.5 0 0 0 5 0L5 7z" />
          <path d="M19 7l-2.5 6a3.5 3.5 0 0 0 5 0L19 7z" />
          <path d="M8 21h8" />
        </svg>
      ),
    },
    {
      title: s.toolWhatsappTitle,
      desc: s.toolWhatsappDesc,
      href: "/herramientas/whatsapp",
      icon: (
        <svg {...iconProps}>
          <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-2xl px-4 pb-14 pt-8 outline-none sm:px-6 sm:pt-12"
      >
        <SkipLink label={t.shell.skipLink} />
        <header className="ui-dot-pattern -mx-4 px-4 pb-2 pt-2 text-center sm:-mx-6 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-fintech-gold-soft">
            {s.eyebrow}
          </p>
          <div
            aria-hidden="true"
            className="mx-auto mt-3 h-px w-16 bg-gradient-to-r from-transparent via-fintech-gold to-transparent"
          />
          <h1 className="mt-4 text-[28px] font-extrabold leading-[1.15] tracking-tight text-slate-50 sm:text-4xl">
            {s.title}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-slate-300 sm:text-base">
            {s.subtitle}
          </p>
          <div className="mt-4 flex justify-center">
            <SimSeal />
          </div>
          <Link
            href={registroHref}
            className="mt-6 flex min-h-[52px] w-full items-center justify-center rounded-full bg-fintech-gold px-6 py-3 text-base font-extrabold text-[#030712] shadow-fintech-md transition hover:bg-fintech-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/70 sm:mx-auto sm:w-auto sm:min-w-[280px]"
          >
            {s.cta}
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            {s.ctaNote}
          </p>
        </header>

        <section aria-label={s.toolsTitle} className="mt-12">
          <h2 className="text-lg font-bold tracking-tight text-slate-50">
            {s.toolsTitle}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3">
            {tools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-fintech-gold/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/60"
              >
                <span className="mt-0.5 shrink-0 text-fintech-gold-soft">
                  {tool.icon}
                </span>
                <span className="min-w-0">
                  <span className="text-[15px] font-bold text-slate-50">
                    {tool.title}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-400">
                    {tool.desc}
                  </span>
                </span>
              </Link>
            ))}
          </div>
          <Link
            href="/herramientas"
            className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-fintech-gold-soft underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/60"
          >
            {s.toolsCta.replace("{n}", String(HERRAMIENTAS_COUNT))}
          </Link>
        </section>

        <section
          aria-label={s.diplomadoTitle}
          className="ui-shine-border mt-10 rounded-2xl border border-fintech-gold/30 bg-fintech-gold/[0.05] p-5"
        >
          <h2 className="text-lg font-bold tracking-tight text-slate-50">
            {s.diplomadoTitle}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            {s.diplomadoDesc}
          </p>
          <Link
            href="/tienda/diplomado-inteligencia-artificial"
            className="mt-3 inline-flex min-h-[44px] items-center text-sm font-bold text-fintech-gold-soft underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/60"
          >
            {s.diplomadoCta}
          </Link>
        </section>

        <p className="mt-10 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center text-[13px] leading-relaxed text-slate-400">
          {s.simNote}
        </p>

        <div className="mt-8 text-center">
          <Link
            href="/planes"
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-slate-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fintech-gold/60"
          >
            {s.plansCta}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
