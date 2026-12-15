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
  // FAQ breve: 3 preguntas cortas de confianza; el FAQ completo
  // (incluida «¿Qué necesito para registrarme?») vive en
  // /herramientas#preguntas-frecuentes.
  const faqBrief = [
    { q: l.faqQ1, a: l.faqA1 },
    { q: l.faqQ2, a: l.faqA2 },
    { q: l.faqQ4, a: l.faqA4 },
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
    <div className="min-h-dvh bg-[#030712] text-slate-100 pb-20 sm:pb-0">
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
        </p>

        {/* Franja de confianza: solo números reales verificables. */}
        <TrustStrip items={trustItems} ariaLabel={l.trustStripAria} />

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
            <div className="mt-5">
              <Link href="/herramientas" className={CTA_CLASS}>
                {l.toolsCardCta}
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
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {summaryPlans.map((plan) => (
              <article key={plan.id} id={plan.id} aria-label={plan.name} className="fintech-card flex scroll-mt-20 flex-col p-5 transition-colors duration-200 hover:border-emerald-500/30 sm:p-6">
                <h3 className="text-lg font-bold text-slate-50">{plan.name}</h3>
                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tabular-nums tracking-tight text-slate-50 sm:text-5xl">{plan.price}</span>
                  <span className="text-base text-slate-400">{p.perMonth}</span>
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{plan.tag}</p>
                <p className="mt-3">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-bold text-emerald-300">
                    {p.trialBadge}
                  </span>
                </p>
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
          <p className="mt-4 text-sm leading-relaxed text-slate-400">{l.simNote}</p>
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
