"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { PublicNav } from "./PublicNav";
import { landingModuleKeys } from "../lib/modules";
import { HERRAMIENTAS } from "../lib/herramientas";
import { PLAN_KEYS } from "../lib/planes";
import { SkipLink } from "./ui";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { GuestTrialButton } from "./GuestTrial";
import { TrustStrip } from "./TrustStrip";

/** Home pública BREVE de Grow Business Platform (orden de Rubén,
 * 2026-12-15: "en home solo el inicio: saludos, el logo y una
 * introducción rápida; la información, los registros y los planes;
 * todo lo demás muévelo a Tools").
 *
 * Lo que queda en la home, en orden: marca (PublicNav) → héroe de
 * bienvenida (saludo, titular, introducción rápida, registro
 * protagonista y nota de simulación) → franja de confianza con
 * números reales → qué incluye el sistema en 4 tarjetas breves con
 * enlace a cada área → tarjeta a Herramientas (conteo derivado del
 * catálogo) → planes resumidos (precios reales de t.planes, con las
 * anclas #plan-* que usa HerramientasSection y enlace a /planes) →
 * 3 preguntas frecuentes cortas + enlace al FAQ completo → cierre
 * con CTA de registro → footer.
 *
 * Lo que se movió a Tools (/herramientas), sin perder contenido:
 * la calculadora de interés compuesto tiene su página pública
 * /herramientas/calculadora-interes-compuesto (y el catálogo apunta
 * ahí); los módulos con mini-paneles, la lista completa de módulos,
 * Seguridad y transparencia, la sección IA, las etapas, cómo
 * empezar y el FAQ completo viven en <PlatformGuide />, montado en
 * /herramientas bajo el catálogo. El detalle completo de planes
 * (tarjetas con beneficios + tabla comparativa) sigue en /planes.
 * La bienvenida inmediata de sync #102 no cambia: el primer pintado
 * SSR trae marca, saludo y CTA también con cookie (RootGate). */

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
  // Qué incluye el sistema, en breve: las 4 áreas con enlace a cada
  // una (patrón /login?next=<ruta>, el mismo de HerramientasSection:
  // sin sesión se entra por login y se aterriza en el área; con
  // sesión, login redirige solo). Invertir es el dashboard de la
  // raíz; Gestionar abre en el CRM.
  const pillars = [
    { id: "pilar-invertir", title: l.modInvertirTitle, desc: l.modInvertirDesc, href: "/login?next=/" },
    { id: "pilar-estudiar", title: l.modEstudiarTitle, desc: l.modEstudiarDesc, href: "/login?next=/estudiar" },
    { id: "pilar-crear", title: l.modCrearTitle, desc: l.modCrearDesc, href: "/login?next=/crear" },
    { id: "pilar-gestionar", title: l.modGestionarTitle, desc: l.modGestionarDesc, href: "/login?next=/crm" },
  ];
  // Planes resumidos: nombre, precio y etiqueta de t.planes (una
  // sola fuente; ningún precio escrito a mano aquí). El detalle con
  // beneficios y la tabla comparativa vive en /planes.
  const summaryPlans = [
    { id: PLAN_CARD_IDS[0], planKey: PLAN_KEYS[0], name: p.nameEsencial, price: p.priceEsencial, tag: p.tagEsencial },
    { id: PLAN_CARD_IDS[1], planKey: PLAN_KEYS[1], name: p.nameCrecimiento, price: p.priceCrecimiento, tag: p.tagCrecimiento },
    { id: PLAN_CARD_IDS[2], planKey: PLAN_KEYS[2], name: p.nameTotal, price: p.priceTotal, tag: p.tagTotal },
  ];
  // FAQ breve: preguntas cortas de confianza (lote B: se suman
  // «¿Quién está detrás?» y «¿Pago único o mensual?»); el FAQ
  // completo vive en /herramientas#preguntas-frecuentes.
  const faqBrief = [
    { q: l.faqQ1, a: l.faqA1 },
    { q: l.faqQ5, a: l.faqA5 },
    { q: l.faqQ6, a: l.faqA6 },
  ];
  // Método Grow en 3 pasos (lote B): nombre propio y pasos
  // numerados, plantilla pregunta → ejemplo → pasos del análisis.
  const methodSteps = [
    { n: "1", title: l.whoStep1Title, desc: l.whoStep1Desc },
    { n: "2", title: l.whoStep2Title, desc: l.whoStep2Desc },
    { n: "3", title: l.whoStep3Title, desc: l.whoStep3Desc },
  ];
  const forWhoYes = [l.forWhoYes1, l.forWhoYes2, l.forWhoYes3];
  const forWhoNo = [l.forWhoNo1, l.forWhoNo2, l.forWhoNo3];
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
  // Franja de confianza: SOLO números reales derivados del código
  // (módulos del menú, pilares, planes, 14 días de prueba, 2
  // idiomas). Nada de usuarios, volumen ni testimonios.
  const trustItems = [
    { value: String(landingModuleKeys().length), label: l.trustModulesLabel },
    { value: String(pillars.length), label: l.trustPillarsLabel },
    { value: String(summaryPlans.length), label: l.trustPlansLabel },
    { value: "14", label: l.trustTrialLabel },
    { value: "2", label: l.trustLanguagesLabel },
  ];

  return (
    <div className="min-h-dvh bg-[#070B14] text-slate-100 pb-20 sm:pb-0">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 outline-none sm:px-6">
        <SkipLink label={t.shell.skipLink} />
        {/* Héroe de bienvenida: saludo, titular, introducción rápida y
            doble CTA (registro + probar sin registro). Sin tarjeta de
            calculadora: vive en su página pública de Herramientas. */}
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
            simBadge={l.heroSimBadge}
            simNote={l.simNote}
            title={l.title}
            subtitle={l.subtitle}
            primaryLabel={l.ctaStartFree}
            primaryHref="/login?mode=register"
            secondaryButton={<GuestTrialButton />}
            tryLine={l.tryLine}
          />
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
          {/* Franja Aprende gratis (propuesta visual lote B): lo
              gratuito primero, antes que los planes. */}
          <Link
            href="/aprende"
            className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-bold text-amber-300 transition-colors hover:text-amber-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
          >
            {l.learnFirstCta}
          </Link>
        </p>

        {/* Franja de confianza: solo números reales verificables. */}
        <TrustStrip items={trustItems} ariaLabel={l.trustStripAria} />

        {/* Quién está detrás (lote B, 2026-12-16): la historia real
            de Rubén, antes enterrada en la guía de Herramientas, con
            el Método Grow en 3 pasos. El círculo con las iniciales
            es el espacio listo para su foto real cuando él apruebe
            usarla; nada de fotos de stock ni equipo inventado. */}
        <section aria-label={l.securityWhoTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <div className="fintech-card relative overflow-hidden p-5 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_16rem_at_0%_-4rem,rgb(245_158_11/0.12),transparent_60%)]"
            />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-400 text-2xl font-extrabold tracking-tight text-[#0B0F19]"
              >
                RN
              </div>
              <div className="min-w-0">
                <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.securityWhoTitle}</h2>
                <p className="mt-1 text-sm font-semibold text-amber-300">{l.whoNameLine}</p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{l.whoStory}</p>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{l.securityWhoBody}</p>
              </div>
            </div>
            <h3 className="relative mt-8 text-lg font-bold text-slate-50">{l.whoMethodTitle}</h3>
            <ol className="relative mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            <div className="relative mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-base font-bold text-emerald-300">{l.forWhoYesTitle}</h3>
                <ul className="mt-2 space-y-1.5">
                  {forWhoYes.map((item) => (
                    <li key={item} className="text-sm leading-relaxed text-slate-300">✓ {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">{l.forWhoNoTitle}</h3>
                <ul className="mt-2 space-y-1.5">
                  {forWhoNo.map((item) => (
                    <li key={item} className="text-sm leading-relaxed text-slate-300">✕ {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Qué incluye el sistema, en breve: 4 áreas con enlace a
            cada una. El detalle con mini-paneles y la lista completa
            de módulos vive en /herramientas (PlatformGuide). */}
        <section aria-label={l.modulesTitle} className="border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.modulesTitle}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.modulesIntro}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {pillars.map((pillar) => (
              <article key={pillar.id} id={pillar.id} aria-label={pillar.title} className="fintech-card scroll-mt-20 p-5 transition-colors duration-200 hover:border-emerald-500/30 sm:p-6">
                <h3 className="text-lg font-bold text-slate-50">{pillar.title}</h3>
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
        </section>

        {/* Herramientas: el catálogo completo vive en /herramientas;
            aquí solo la tarjeta de entrada, con el conteo real
            derivado del catálogo (HERRAMIENTAS.length). */}
        <section aria-label={l.toolsCardTitle.replace("{count}", String(HERRAMIENTAS.length))} className="border-t border-slate-800/80 py-12 sm:py-16">
          <div className="fintech-card p-5 sm:p-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              {l.toolsCardTitle.replace("{count}", String(HERRAMIENTAS.length))}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {l.toolsCardDesc}
            </p>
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
          </div>
        </section>

        {/* Planes resumidos: precios reales de t.planes con las
            anclas #plan-*; el detalle con beneficios y la tabla
            comparativa vive en /planes. */}
        <section id="planes" aria-label={l.plansTitle} className="scroll-mt-20 border-t border-slate-800/80 py-12 sm:py-16">
          <h2 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">{l.plansTitle}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.plansIntro}
          </p>
          {/* Dos caminos con nombre propio (lote D): pago único para
              aprender (Diplomado/manuales, es tuyo) y plan mensual
              para el sistema completo, sin cobro automático. Sin
              prometer ingresos: el argumento es control. */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4">
              <h3 className="text-base font-bold text-amber-200">{l.oneTimeTitle}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{l.oneTimeDesc}</p>
              <Link href="/tienda/diplomado-inteligencia-artificial" className="mt-3 inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
                {l.oneTimeCta}
              </Link>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-base font-bold text-slate-50">{l.monthlyTitle}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{l.monthlyDesc}</p>
            </article>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {summaryPlans.map((plan) => (
              <article key={plan.id} id={plan.id} aria-label={plan.name} className="fintech-card flex scroll-mt-20 flex-col p-5 transition-colors duration-200 hover:border-emerald-500/30 sm:p-6">
                <h3 className="text-lg font-bold text-slate-50">{plan.name}</h3>
                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tabular-nums tracking-tight text-slate-50 sm:text-5xl">{plan.price}</span>
                  <span className="text-base text-slate-400">{p.perMonth}</span>
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{plan.tag}</p>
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

        {/* Cierre final: CTA + microcopy de activación por admin. */}
        <section aria-label={l.finalTitle} className="border-t border-slate-800/80 py-12 text-center sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.finalTitle}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {l.finalDesc}
          </p>
          <div className="mt-6 flex justify-center">
            <StartFreeCta label={l.ctaStartFree} />
          </div>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-400">{l.howStep2Desc}</p>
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
