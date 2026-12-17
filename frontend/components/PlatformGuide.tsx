"use client";

// Guía de la plataforma (2026-12-15, orden de Rubén: home breve y
// todo lo demás a Tools). Aquí vive el contenido que antes cargaba
// la home: los 4 pilares con sus mini-paneles honestos, la lista
// completa de módulos por categoría, Seguridad y transparencia, la
// sección IA y Automatización, las etapas por plan, cómo empezar y
// el FAQ completo. Se monta en /herramientas, bajo el catálogo de
// herramientas. Contenido estático: no lee el token ni dispara
// llamadas autenticadas; los mini-paneles de ejemplo van etiquetados
// "Ejemplo" y ningún precio se escribe a mano (t.planes / t.nav).
import Link from "next/link";
import dynamic from "next/dynamic";
import { useLanguage } from "../lib/i18n";
import { landingModulesByCategory, CATEGORY_TITLE_KEY } from "../lib/modules";
import { Skeleton } from "./Skeleton";

// La sección IA va diferida como en la antigua home: está bajo el
// pliegue y no debe viajar en el bundle inicial de /herramientas.
const sectionLoading = () => <SectionLoadingSkeleton />;
function SectionLoadingSkeleton() {
  const { t } = useLanguage();
  return (
    <div role="status">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-44 w-full rounded-xl" ariaLabel={t.misc.loadingAria} />
    </div>
  );
}
const LandingAi = dynamic(() => import("./LandingAi").then((m) => m.LandingAi), {
  ssr: false,
  loading: sectionLoading,
});

const CTA_CLASS =
  "inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors duration-200 hover:bg-blue-700 hover:shadow-blue-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:w-auto";

function StartFreeCta({ label }: { label: string }) {
  return (
    <Link href="/login?mode=register" className={CTA_CLASS}>
      {label}
    </Link>
  );
}

/** Acordeón de sección (lote C, 2026-12-16): la guía completa sigue
 * accesible, pero la página se escanea por títulos sin cargar todo
 * el texto de golpe. <details> nativo: sin JS extra ni peso. */
function GuideAccordion({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <details className="fintech-card mt-6 p-5 sm:p-6">
      <summary className="flex min-h-[44px] cursor-pointer items-center text-xl font-bold tracking-tight text-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60">
        {title}
      </summary>
      {intro ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{intro}</p> : null}
      <div className="mt-6">{children}</div>
    </details>
  );
}

export function PlatformGuide() {
  const { t } = useLanguage();
  const l = t.landing;
  const p = t.planes;
  const c = t.clases;
  const pillars = [
    { id: "pilar-invertir", title: l.modInvertirTitle, desc: l.modInvertirDesc },
    { id: "pilar-estudiar", title: l.modEstudiarTitle, desc: l.modEstudiarDesc },
    { id: "pilar-crear", title: l.modCrearTitle, desc: l.modCrearDesc },
    { id: "pilar-gestionar", title: l.modGestionarTitle, desc: l.modGestionarDesc },
  ];
  // Módulos extra agrupados por categoría (derivados de MODULES: si
  // el menú cambia, la lista cambia sola). Solo nombres: la lista
  // completa vive en el menú al entrar.
  const moreModulesByCategory = landingModulesByCategory();
  const categoryTitle = (cat: string) => l[CATEGORY_TITLE_KEY[cat]] ?? cat;
  const steps = [
    { n: "1", title: l.howStep1Title, desc: l.howStep1Desc },
    { n: "2", title: l.howStep2Title, desc: l.howStep2Desc },
    { n: "3", title: l.howStep3Title, desc: l.howStep3Desc },
  ];
  // Segmentación por etapa: cada etapa enlaza a su tarjeta de plan
  // en /planes (las anclas #plan-* viven allí y en la home breve).
  const stages = [
    { stage: l.stageStartTitle, name: p.nameEsencial, tag: p.tagEsencial, href: "/planes#plan-esencial" },
    { stage: l.stageGrowTitle, name: p.nameCrecimiento, tag: p.tagCrecimiento, href: "/planes#plan-crecimiento" },
    { stage: l.stageScaleTitle, name: p.nameTotal, tag: p.tagTotal, href: "/planes#plan-total" },
  ];
  // Seguridad y Transparencia: solo hechos reales sobre la
  // plataforma. Nada inventado: sin equipo, fotos, sellos ni
  // certificaciones.
  const securityItems = [
    { title: l.securityDataTitle, body: l.securityDataBody },
    { title: l.securityAccountTitle, body: l.securityAccountBody },
    { title: l.securityWhoTitle, body: l.securityWhoBody },
    { title: l.securityPurposeTitle, body: l.securityPurposeBody },
    { title: l.securitySimTitle, body: l.securitySimBody },
  ];
  // FAQ completo: las preguntas de confianza del lote B se suman a
  // las 4 originales (la home breve muestra 4 y enlaza aquí).
  const faqItems = [
    { q: l.faqQ1, a: l.faqA1 },
    { q: l.faqQ2, a: l.faqA2 },
    { q: l.faqQ3, a: l.faqA3 },
    { q: l.faqQ4, a: l.faqA4 },
    { q: l.faqQ5, a: l.faqA5 },
    { q: l.faqQ6, a: l.faqA6 },
    { q: l.faqQ7, a: l.faqA7 },
  ];
  // Mini-índice de las 6 herramientas de Clases (mini-panel Estudiar).
  const classTools = [
    { name: c.calcTitle, desc: l.pillarEstudiarTool1Desc },
    { name: c.convTitle, desc: l.pillarEstudiarTool2Desc },
    { name: c.chartTitle, desc: l.pillarEstudiarTool3Desc },
    { name: c.indTitle, desc: l.pillarEstudiarTool4Desc },
    { name: c.btcTitle, desc: l.pillarEstudiarTool5Desc },
    { name: c.rentTitle, desc: l.pillarEstudiarTool6Desc },
  ];

  return (
    <>
      {/* Módulos: 4 bloques verticales (uno por pilar) con mini-panel
          honesto y CTA propio; después, la lista completa de módulos
          por categoría. Los mini-paneles son estáticos (sin fetch,
          sin token, sin datos falsos); el contenido de ejemplo va
          etiquetado "Ejemplo". */}
      <section aria-label={l.modulesTitle} className="border-t border-slate-800/80 py-14 sm:py-20">
        <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.modulesTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {l.modulesIntro}
        </p>
        <div className="mt-8 space-y-8">
          {pillars.map((pillar, i) => (
            <article key={pillar.id} id={pillar.id} aria-label={pillar.title} className="fintech-card scroll-mt-20 p-5 transition-colors duration-200 hover:border-emerald-500/30 sm:p-6">
              <h3 className="text-lg font-bold text-slate-50">{pillar.title}</h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{pillar.desc}</p>
              {/* Mini-panel Invertir: evaluador de estrategia (estático). */}
              {i === 0 && (
                <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0F19]/70 p-4">
                  <p className="text-sm font-semibold text-slate-100">{l.pillarInvertirPanelTitle}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">{l.pillarInvertirPanelBody}</p>
                  <p className="mt-2 text-sm font-medium text-amber-400">{l.pillarInvertirSimNote}</p>
                </div>
              )}
              {/* Mini-panel Estudiar: índice de las 6 herramientas de Clases. */}
              {i === 1 && (
                <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0F19]/70 p-4">
                  <p className="text-sm font-semibold text-slate-100">{l.pillarEstudiarPanelTitle}</p>
                  <ul className="mt-2 space-y-2">
                    {classTools.map((tool) => (
                      <li key={tool.name} className="text-sm leading-relaxed text-slate-400">
                        <span className="font-semibold text-slate-200">{tool.name}</span>
                        {" — "}
                        {tool.desc}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm font-medium text-amber-400">{l.pillarEstudiarAuthNote}</p>
                </div>
              )}
              {/* Mini-panel Crear: muestra del generador de logo (SVG en
                  navegador, sin backend), etiquetada como ejemplo. */}
              {i === 2 && (
                <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0F19]/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-100">{l.pillarCrearPanelTitle}</p>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-slate-200">
                      {l.exampleLabel}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <svg viewBox="0 0 96 96" className="h-24 w-24 shrink-0 rounded-xl" role="img" aria-label={l.pillarCrearPanelTitle}>
                      <rect width="96" height="96" rx="16" fill="#2563eb" />
                      <path d="M48 22 L74 70 L22 70 Z" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinejoin="round" />
                      <circle cx="48" cy="58" r="7" fill="#ffffff" />
                    </svg>
                    <p className="max-w-sm text-sm leading-relaxed text-slate-400">{l.pillarCrearPanelBody}</p>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{l.pillarCrearNote}</p>
                </div>
              )}
              {/* Mini-panel Gestionar: contacto + plantilla de ejemplo. */}
              {i === 3 && (
                <div className="mt-4 rounded-lg border border-white/10 bg-[#0B0F19]/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-100">{l.pillarGestionarPanelTitle}</p>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-slate-200">
                      {l.exampleLabel}
                    </span>
                  </div>
                  <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-sm font-semibold text-slate-100">{l.pillarGestionarContactName}</p>
                    <p className="mt-0.5 text-sm text-slate-400">{l.pillarGestionarContactEmail}</p>
                    <p className="text-sm text-slate-400">{l.pillarGestionarContactPhone}</p>
                  </div>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {l.pillarGestionarTemplateLabel}
                  </p>
                  <p className="mt-1 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm leading-relaxed text-slate-200">
                    {l.pillarGestionarTemplate}
                  </p>
                </div>
              )}
              <div className="mt-4">
                <StartFreeCta label={l.ctaStartFree} />
              </div>
            </article>
          ))}
        </div>
        <h3 className="mt-8 text-lg font-bold text-slate-50">{l.moreModulesTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{l.moreModulesIntro}</p>
        <div className="mt-4 space-y-5">
          {moreModulesByCategory.map((group) => (
            <div key={group.category}>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
                {categoryTitle(group.category)}
              </h4>
              <ul className="flex flex-wrap gap-2">
                {group.items.map(({ key, adminOnly }) => (
                  <li
                    key={key}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors duration-200 hover:border-emerald-500/40 hover:text-white"
                  >
                    {t.nav[key].label}
                    {adminOnly && <span className="text-slate-400"> ({l.adminOnlyTag})</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Seguridad y Transparencia: solo hechos reales. */}
      <section aria-label={l.securityTitle} className="border-t border-slate-800/80 py-14 sm:py-20">
        <GuideAccordion title={l.securityTitle} intro={l.securityIntro}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {securityItems.map((item) => (
              <article key={item.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <h3 className="text-base font-bold text-slate-50">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.body}</p>
              </article>
            ))}
          </div>
        </GuideAccordion>
      </section>

      {/* Sección IA y Automatización (13 herramientas reales). */}
      <LandingAi />

      {/* Para cada etapa: Empieza / Crece / Escala → su plan en /planes. */}
      <section id="etapas" aria-label={l.stageTitle} className="scroll-mt-20 border-t border-slate-800/80 py-14 sm:py-20">
        <GuideAccordion title={l.stageTitle} intro={l.stageIntro}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {stages.map((s) => (
            <article key={s.stage} className="fintech-card flex flex-col p-5 transition-colors duration-200 hover:border-emerald-500/30">
              <h3 className="text-lg font-bold text-slate-50">{s.stage}</h3>
              <p className="mt-2 text-base font-semibold text-slate-100">{s.name}</p>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-400">{s.tag}</p>
              <Link
                href={s.href}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-lg px-3 py-3 text-sm font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                {l.stageCta}: {s.name}
              </Link>
            </article>
          ))}
          </div>
        </GuideAccordion>
      </section>

      {/* Cómo empezar */}
      <section aria-label={l.howTitle} className="border-t border-slate-800/80 py-14 sm:py-20">
        <GuideAccordion title={l.howTitle}>
          <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-base font-extrabold tabular-nums text-white shadow-lg shadow-blue-600/25">
                  {s.n}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-50">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.desc}</p>
              </li>
            ))}
          </ol>
        </GuideAccordion>
      </section>

      {/* Preguntas frecuentes completas: la home breve enlaza aquí.
          Cada pregunta es su propio acordeón (lote C): se escanea
          por pregunta y la respuesta abre a un toque. */}
      <section id="preguntas-frecuentes" aria-label={l.faqTitle} className="scroll-mt-20 border-t border-slate-800/80 py-14 sm:py-20">
        <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">{l.faqTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {l.faqIntro}
        </p>
        <div className="mt-8 space-y-4">
          {faqItems.map((item) => (
            <details key={item.q} className="fintech-card p-5">
              <summary className="flex min-h-[44px] cursor-pointer items-center text-base font-bold text-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60">
                {item.q}
              </summary>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
