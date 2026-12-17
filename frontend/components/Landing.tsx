"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { PublicNav } from "./PublicNav";
import { HERRAMIENTAS } from "../lib/herramientas";
import { PLAN_KEYS } from "../lib/planes";
import { SkipLink } from "./ui";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { GuestTrialButton } from "./GuestTrial";
import { TrustStrip } from "./TrustStrip";

/** Home pública de Grow Business Platform — narrativa de ecosistema
 * (2026-12-16, propuesta aprobada por Rubén con veredictos en
 * analisis-narrativa-home-2026-12-16.md).
 *
 * La home ya no vende una colección de herramientas: presenta GROW
 * como un ecosistema para aprender, invertir por simulación, crear y
 * gestionar. Orden: héroe (promesa + tagline + arte de Canva + CTA
 * principal «Regístrate gratis» y secundario «Explorar la
 * plataforma», con la prueba sin registro de 15 min como acción
 * menor) → franja de confianza con cifras reales unificadas (33
 * herramientas derivadas del catálogo, 4 pilares, 14 días, 2
 * idiomas) → 4 pilares una sola vez (INVEST / LEARN / CREATE /
 * MANAGE) → metodología Aprende → Experimenta → Construye →
 * Gestiona → Tecnología para emprendedores + tarjeta de herramientas
 * → UNA sección transparente de simulación → dos caminos (Academia
 * pago único vs GROW Platform planes) → Detrás de GROW (bio corta;
 * la historia completa vive en /fundador) → FAQ breve → cierre.
 *
 * Fuera de la home (propuesta aceptada): «para quién es/no es»,
 * «proyecto unipersonal», repeticiones de 14 días y de dinero-real,
 * explicaciones de activación (viven en registro/FAQ). La simulación
 * con dinero virtual sigue visible: sección propia + línea legal en
 * el pie. Bienvenida inmediata intacta: el primer pintado SSR trae
 * marca, saludo y CTA también con cookie (RootGate). */

const CTA_CLASS =
  "inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors duration-200 hover:bg-blue-700 hover:shadow-blue-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:w-auto";

/** Ids de ancla de las tarjetas de plan resumidas: los mismos que
 * PlanesPanel (plan-esencial, plan-crecimiento, plan-total) para que
 * «Ver en qué plan va» (/#plan-<clave> desde HerramientasSection) y
 * los enlaces #plan-* sigan aterrizando en la home. */
const PLAN_CARD_IDS = ["plan-esencial", "plan-crecimiento", "plan-total"] as const;

function StartFreeCta({ label }: { label: string }) {
  return (
    <Link href="/login?mode=register" className={CTA_CLASS}>
      {label}
    </Link>
  );
}

/** Iconos de pilar en SVG propio (narrativa 2026-12-16): la
 * generación de iconos en Canva chocó con el enfriamiento de cuota
 * de créditos; estos SVG en línea son más ligeros y nítidos que una
 * imagen rasterizada y no añaden peso de red. Decorativos. */
function PillarIcon({ kind }: { kind: "invest" | "learn" | "create" | "manage" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
    className: "h-7 w-7",
  };
  if (kind === "invest") {
    return (
      <svg {...common}>
        <path d="M4 20V10" />
        <path d="M10 20V4" />
        <path d="M16 20v-8" />
        <path d="M21 20H3" />
        <path d="m14 6 4-3 2 3" />
      </svg>
    );
  }
  if (kind === "learn") {
    return (
      <svg {...common}>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <path d="M12 6v4" />
        <path d="M9.5 8h5" />
      </svg>
    );
  }
  if (kind === "create") {
    return (
      <svg {...common}>
        <path d="m12 19 7-7 3 3-7 7-3-3z" />
        <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="m2 2 7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="m15.5 17.5 2 2 3.5-4" />
    </svg>
  );
}

export function Landing() {
  const { t } = useLanguage();
  const l = t.landing;
  const p = t.planes;
  // CTA sticky discreto solo en móvil, visible cuando el héroe ya
  // quedó arriba (el visitante que baja hasta los planes no tiene
  // que subir a buscar un CTA).
  const heroRef = useRef<HTMLElement | null>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const bottom = heroRef.current?.getBoundingClientRect().bottom ?? 0;
      setShowStickyCta(bottom < 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Los 4 pilares del ecosistema, una sola vez, con marca en inglés
  // (INVEST / LEARN / CREATE / MANAGE) y texto traducido. Enlace a
  // cada área (patrón /login?next=<ruta>: sin sesión se entra por
  // login y se aterriza en el área; con sesión, login redirige).
  const pillars = [
    { id: "pilar-invertir", brand: l.pillarInvestBrand, icon: "invest" as const, title: l.modInvertirTitle, desc: l.modInvertirDesc, href: "/login?next=/" },
    { id: "pilar-estudiar", brand: l.pillarLearnBrand, icon: "learn" as const, title: l.modEstudiarTitle, desc: l.modEstudiarDesc, href: "/login?next=/estudiar" },
    { id: "pilar-crear", brand: l.pillarCreateBrand, icon: "create" as const, title: l.modCrearTitle, desc: l.modCrearDesc, href: "/login?next=/crear" },
    { id: "pilar-gestionar", brand: l.pillarManageBrand, icon: "manage" as const, title: l.modGestionarTitle, desc: l.modGestionarDesc, href: "/login?next=/crm" },
  ];
  // Metodología en 4 pasos: Aprende → Experimenta → Construye →
  // Gestiona (reemplaza el Método Grow de 3 pasos de los lotes A–D).
  const methodSteps = [
    { n: "1", title: l.methodStep1Title, desc: l.methodStep1Desc },
    { n: "2", title: l.methodStep2Title, desc: l.methodStep2Desc },
    { n: "3", title: l.methodStep3Title, desc: l.methodStep3Desc },
    { n: "4", title: l.methodStep4Title, desc: l.methodStep4Desc },
  ];
  const techBullets = [l.tech1, l.tech2, l.tech3, l.tech4, l.tech5];
  // Planes resumidos: nombre, precio y etiqueta de t.planes (una
  // sola fuente; ningún precio escrito a mano aquí). El detalle con
  // beneficios y la tabla comparativa vive en /planes.
  const summaryPlans = [
    {
      id: PLAN_CARD_IDS[0],
      planKey: PLAN_KEYS[0],
      name: p.nameEsencial,
      price: p.priceEsencial,
      tag: p.tagEsencial,
      benefits: [p.fCrm, p.fFacturas, p.fInventario, p.fCorreos],
    },
    {
      id: PLAN_CARD_IDS[1],
      planKey: PLAN_KEYS[1],
      name: p.nameCrecimiento,
      price: p.priceCrecimiento,
      tag: p.tagCrecimiento,
      recommended: true,
      benefits: [p.includesEsencial, p.fInvertir, p.fEstudiar, p.fCrear],
    },
    {
      id: PLAN_CARD_IDS[2],
      planKey: PLAN_KEYS[2],
      name: p.nameTotal,
      price: p.priceTotal,
      tag: p.tagTotal,
      benefits: [p.includesCrecimiento, p.fTalento, p.fPlanillas, p.fAnalisis],
    },
  ];
  // FAQ breve: 3 preguntas de confianza; el FAQ completo vive en
  // /herramientas#preguntas-frecuentes.
  const faqBrief = [
    { q: l.faqQ1, a: l.faqA1 },
    { q: l.faqQ5, a: l.faqA5 },
    { q: l.faqQ6, a: l.faqA6 },
  ];
  // Aviso de prueba caducada (?guest=expired, tras 15 min de invitado):
  // se lee de la URL en el cliente, sin useSearchParams (sin Suspense).
  const [guestExpired, setGuestExpired] = useState(false);
  useEffect(() => {
    try {
      setGuestExpired(new URLSearchParams(window.location.search).get("guest") === "expired");
    } catch {
      setGuestExpired(false);
    }
  }, []);
  // H-02 (QA TBT-Herramientas, 2026-11-24): «Ver en qué plan va» desde
  // /herramientas navega a /#plan-<clave>; este efecto desplaza al
  // ancla tras la hidratación cuando la URL trae #plan-* (con las
  // tarjetas resumidas el elemento existe desde el primer render,
  // pero el reintento cubre el desplazamiento del router).
  useEffect(() => {
    let hash = "";
    try {
      hash = window.location.hash;
    } catch {
      return;
    }
    if (!hash.startsWith("#plan-")) return;
    const id = hash.slice(1);
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView();
        clearInterval(timer);
        return;
      }
      tries += 1;
      if (tries >= 50) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);
  // Cifras del hero (2026-12-16, hero de negocio pequeño): solo las
  // dos verificadas — 33 herramientas derivadas del catálogo real y
  // 14 días de prueba gratis. «28 módulos», «4 pilares» y «2 idiomas»
  // salieron como cifras del hero. Nada de usuarios ni volumen.
  const trustItems = [
    { value: String(HERRAMIENTAS.length), label: l.trustModulesLabel },
    { value: "14", label: l.trustTrialLabel },
  ];

  return (
    <div className="min-h-dvh bg-[#070B14] text-slate-100 pb-20 sm:pb-0">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 outline-none sm:px-6">
        <SkipLink label={t.shell.skipLink} />
        {/* Héroe del ecosistema: promesa, tagline y doble CTA
            (registro protagonista + explorar). La prueba sin registro
            de 15 min se conserva como acción menor junto a la línea
            de prueba, sin competir con los dos CTA principales. */}
        <section ref={heroRef}>
          {guestExpired && (
            <div role="status" className="mb-4 rounded-xl border border-amber-700/60 bg-amber-500/10 px-4 py-3.5 text-sm leading-relaxed text-amber-300">
              {t.guest.expired}{" "}
              <Link href="/login?mode=register" className="font-semibold text-amber-200 underline">
                {t.guest.bannerCta}
              </Link>
            </div>
          )}
          <Hero
            eyebrow={l.eyebrow}
            title={l.title}
            subtitle={l.subtitle}
            tagline={l.heroTagline}
            bgImage={{ src: "/hero-grow.webp", srcSm: "/hero-grow-sm.webp", alt: l.heroArtAlt }}
            primaryLabel={l.ctaStartFree}
            primaryHref="/login?mode=register"
            secondaryLabel={l.ctaExplore}
            secondaryHref="#pilares"
            tryLine={l.tryLine}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <GuestTrialButton variant="link" />
            <Link
              href="/aprende"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-bold text-amber-300 transition-colors hover:text-amber-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
            >
              {l.learnFirstCta}
            </Link>
          </div>
        </section>

        {/* Atajo visible desde el héroe hacia los planes: prueba
            gratis prominente + enlace al ancla #planes. */}
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
          <span className="rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-sm font-bold text-emerald-300">
            {p.trialBadge}
          </span>
          <a
            href="#planes"
            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-bold text-blue-300 transition-colors hover:text-blue-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          >
            {l.priceStripCta}
          </a>
        </p>

        {/* Franja de confianza: solo cifras reales verificables. */}
        <TrustStrip items={trustItems} ariaLabel={l.trustStripAria} />

        {/* Cuatro pilares, una sola vez: marca en inglés + título y
            descripción traducidos + icono SVG + enlace a cada área.
            El detalle con mini-paneles vive en /herramientas. */}
        <section id="pilares" aria-label={l.modulesTitle} className="scroll-mt-20 border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.modulesTitle}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.modulesIntro}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {pillars.map((pillar) => (
              <article key={pillar.id} id={pillar.id} aria-label={pillar.title} className="fintech-card scroll-mt-20 p-5 transition-colors duration-200 hover:border-amber-400/40 sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <PillarIcon kind={pillar.icon} />
                  </span>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">{pillar.brand}</p>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-50">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{pillar.desc}</p>
                <Link
                  href={pillar.href}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg px-3 py-3 text-sm font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
                >
                  {l.pillarEnterCta.replace("{area}", pillar.title)}
                </Link>
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-sm font-extrabold uppercase tracking-[0.25em] text-slate-400">
            {l.brandTagline}
          </p>
          <p className="mt-2 text-center">
            <Link
              href="/herramientas"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-base font-bold text-blue-300 transition-colors hover:text-blue-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              {l.pillarsCta}
            </Link>
          </p>
        </section>

        {/* Metodología: Aprende → Experimenta → Construye → Gestiona. */}
        <section aria-label={l.whoMethodTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.whoMethodTitle}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{l.methodIntro}</p>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {methodSteps.map((s) => (
              <li key={s.n} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-sm font-extrabold tabular-nums text-[#0B0F19]">
                  {s.n}
                </span>
                <p className="mt-3 text-base font-bold text-slate-50">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Capturas reales del producto (2026-12-16): tomadas del
            sitio real, sin mockups. Lazy: fuera del héroe. */}
        <section aria-label={l.shotsTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.shotsTitle}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{l.shotsIntro}</p>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <img
              src="/shot-home.webp"
              alt={l.shotHomeAlt}
              loading="lazy"
              width={1280}
              height={800}
              className="w-full rounded-2xl border border-slate-800 object-cover"
            />
            <img
              src="/shot-herramientas.webp"
              alt={l.shotToolsAlt}
              loading="lazy"
              width={1280}
              height={800}
              className="w-full rounded-2xl border border-slate-800 object-cover"
            />
            <img
              src="/shot-planes.webp"
              alt={l.shotPlansAlt}
              loading="lazy"
              width={1280}
              height={800}
              className="w-full rounded-2xl border border-slate-800 object-cover"
            />
          </div>
        </section>

        {/* Tecnología para emprendedores + tarjeta de herramientas
            (conteo derivado del catálogo, nunca a mano). */}
        <section aria-label={l.techTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.techTitle}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{l.techIntro}</p>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {techBullets.map((b) => (
              <li key={b} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-slate-200">
                {b}
              </li>
            ))}
            <li className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] px-4 py-3 text-sm font-bold text-amber-200">
              {l.toolsCardTitle.replace("{count}", String(HERRAMIENTAS.length))}
            </li>
          </ul>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-400">{l.toolsCardDesc}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/herramientas" className={CTA_CLASS}>
              {l.toolsCardCta}
            </Link>
            <Link
              href="/aprende"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-amber-400/50 bg-amber-400/10 px-5 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 sm:w-auto"
            >
              {l.learnCta}
            </Link>
          </div>
        </section>

        {/* Transparencia de simulación: UNA sección consolidada (antes
            el aviso se repetía en 3–4 bloques). La línea legal del
            pie la respalda; el aviso nunca desaparece. */}
        <section aria-label={l.simSectionTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.07] p-5 sm:p-6">
            <h2 className="text-xl font-bold tracking-tight text-amber-200 sm:text-2xl">{l.simSectionTitle}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">{l.simSectionBody}</p>
          </div>
        </section>

        {/* Dos caminos con nombre: Academia (pago único) vs GROW
            Platform (suscripción), con los planes resumidos y las
            anclas #plan-*; el detalle vive en /planes. */}
        <section id="planes" aria-label={l.plansTitle} className="scroll-mt-20 border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">{l.plansTitle}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.plansIntro}
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4">
              <h3 className="text-base font-bold text-amber-200">{l.academiaPathTitle}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{l.academiaPathDesc}</p>
              <p className="mt-2 text-sm font-semibold text-slate-200">{l.oneTimeTitle}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{l.oneTimeDesc}</p>
              <div className="mt-3 flex flex-wrap gap-x-4">
                <Link href="/login?next=/estudiar" className="inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
                  {l.academiaPathCta}
                </Link>
                <Link href="/tienda/diplomado-inteligencia-artificial" className="inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
                  {l.oneTimeCta}
                </Link>
              </div>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-base font-bold text-slate-50">{l.platformPathTitle}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{l.platformPathDesc}</p>
              <p className="mt-2 text-sm font-semibold text-slate-200">{l.monthlyTitle}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{l.monthlyDesc}</p>
            </article>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {summaryPlans.map((plan) => (
              <article
                key={plan.id}
                id={plan.id}
                aria-label={plan.name}
                className={`fintech-card relative flex scroll-mt-20 flex-col p-5 transition-colors duration-200 sm:p-6 ${
                  plan.recommended
                    ? "border-amber-500/60 shadow-[0_0_0_1px_rgba(245,158,11,0.35)]"
                    : "hover:border-emerald-500/30"
                }`}
              >
                {plan.recommended && (
                  <span className="absolute -top-3 left-4 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-950">
                    {l.planRecommended}
                  </span>
                )}
                <h3 className="text-lg font-bold text-slate-50">{plan.name}</h3>
                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tabular-nums tracking-tight text-slate-50 sm:text-5xl">{plan.price}</span>
                  <span className="text-base text-slate-400">{p.perMonth}</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{plan.tag}</p>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-slate-300">
                  {plan.benefits.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span aria-hidden="true" className="text-emerald-400">✓</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5">
                  <Link href={`/login?mode=register&plan=${plan.planKey}`} className={CTA_CLASS}>
                    {p.startWith.replace("{plan}", plan.name)}
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6">
            <Link
              href="/planes"
              className="inline-flex min-h-[44px] items-center rounded-lg px-2 py-2.5 text-base font-bold text-blue-300 transition-colors hover:text-blue-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              {l.priceStripCta}
            </Link>
          </p>
        </section>

        {/* Detrás de GROW: bio corta y profesional con credenciales
            reales. La historia completa, formación y publicaciones
            viven en /fundador. Sin fotos falsas: monograma RN +
            recorte del arte de Canva (lazy, fuera del héroe). */}
        <section aria-label={l.founderTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <div className="fintech-card relative overflow-hidden p-5 sm:p-6">
            <img
              src="/fundador-grow.webp"
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(7_11_20/0.92)_0%,rgb(7_11_20/0.72)_60%,rgb(7_11_20/0.35)_100%)]"
            />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-400 text-2xl font-extrabold tracking-tight text-[#0B0F19]"
              >
                RN
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">{l.founderKicker}</p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.founderTitle}</h2>
                <p className="mt-1 text-sm font-semibold text-slate-200">{l.whoNameLine}</p>
                <p className="mt-0.5 text-sm font-medium text-amber-300">{l.founderRole}</p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{l.whoStory}</p>
                <p className="mt-3 max-w-2xl text-sm font-semibold leading-relaxed text-slate-200">{l.founderCreds}</p>
                <p className="mt-3 max-w-2xl text-sm italic leading-relaxed text-slate-300">«{l.founderQuote}»</p>
                <Link
                  href="/sobre-el-fundador"
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                >
                  {l.founderCta}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes, en breve: 3 cortas; el FAQ completo
            vive en /herramientas#preguntas-frecuentes. */}
        <section aria-label={l.faqTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.faqTitle}</h2>
          <dl className="mt-8 space-y-4">
            {faqBrief.map((item) => (
              <div key={item.q} className="fintech-card p-5">
                <dt className="text-base font-bold text-slate-50">{item.q}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-slate-400">{item.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5">
            <Link
              href="/herramientas#preguntas-frecuentes"
              className="inline-flex min-h-[44px] items-center rounded-lg px-2 py-2.5 text-base font-bold text-blue-300 transition-colors hover:text-blue-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              {l.faqMoreLink}
            </Link>
          </p>
        </section>

        {/* Cierre: próximo paso + CTA, sin explicaciones de
            activación (viven en el registro y el FAQ). */}
        <section aria-label={l.finalTitle} className="border-t border-slate-800/80 py-12 text-center sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.finalTitle}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.finalDesc}
          </p>
          <p className="mt-3 text-base font-bold tracking-tight text-amber-300">{l.finalSteps}</p>
          <p className="mt-1 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">{l.finalWelcome}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <StartFreeCta label={l.ctaStartFree} />
            <Link
              href="/aprende"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-amber-400/50 bg-amber-400/10 px-5 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 sm:w-auto"
            >
              {l.learnCta}
            </Link>
          </div>
        </section>
      </main>
      {/* CTA sticky discreto solo en móvil, tras pasar el héroe. La
          raíz lleva pb-20 en móvil para que esta barra fija no tape
          el cierre ni el footer al llegar al final. */}
      {showStickyCta && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/80 bg-[#0B0F19] sm:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
            <p className="min-w-0 text-xs leading-snug text-slate-400">
              {p.trialBadge}, {p.nameEsencial} {p.priceEsencial}
              {p.perMonth}
            </p>
            <Link href="/login?mode=register" className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60">
              {l.ctaStartFree}
            </Link>
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}
