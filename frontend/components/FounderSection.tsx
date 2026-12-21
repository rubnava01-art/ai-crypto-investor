"use client";

import Link from "next/link";
import { useLanguage } from "../lib/i18n";
import { OriginFlags } from "./OriginFlags";

/** Página «Sobre el fundador» (narrativa 2026-12-16): historia
 * completa, formación, publicaciones y experiencia de Rubén
 * Navarrete con credenciales reales exactas de su hoja de vida
 * 2022. Sin títulos inflados: la Licenciatura en Marketing (UTN) y
 * el Tecnólogo en Sistemas Computacionales son sus títulos; las
 * publicaciones enlazan a las memorias universitarias en Issuu.
 * Foto real del fundador (retrato suyo, 2026-12-17) + arte de
 * marca de Canva de fondo. */

const PUBLICATIONS = [
  { titleKey: "pub0Title", descKey: "pub0Desc", href: null },
  {
    titleKey: "pub1Title",
    descKey: "pub1Desc",
    href: "https://issuu.com/utnuniversity/docs/ebook-ii-jornadas-internacionales-u/800",
  },
  {
    titleKey: "pub2Title",
    descKey: "pub2Desc",
    href: "https://issuu.com/utnuniversity/docs/memorias_ii_congreso_modelo_didacti/80",
  },
  {
    titleKey: "pub3Title",
    descKey: "pub3Desc",
    href: "https://issuu.com/utnuniversity/docs/ebook_memorias_del_vi_congreso_redu/50",
  },
  {
    titleKey: "pub4Title",
    descKey: "pub4Desc",
    href: "https://issuu.com/utnuniversity/docs/psicologi_a_-_ii_congreso/60",
  },
  { titleKey: "pub5Title", descKey: "pub5Desc", href: null },
  { titleKey: "pub6Title", descKey: "pub6Desc", href: null },
] as const;

export function FounderSection() {
  const { t } = useLanguage();
  const f = t.fundador;
  const education = [
    { title: f.edu1Title, desc: f.edu1Desc },
    { title: f.edu2Title, desc: f.edu2Desc },
    { title: f.edu3Title, desc: f.edu3Desc },
  ];
  const experience = [f.exp1, f.exp2, f.exp3, f.exp4, f.exp5];
  return (
    <div className="py-10 sm:py-14">
      {/* Encabezado: arte de marca (Canva) de fondo + retrato real
          del fundador (foto suya en blanco y negro, 2026-12-17). */}
      <div className="fintech-card relative overflow-hidden p-5 sm:p-8">
        <img
          src="/fundador-grow.webp"
          alt={f.artAlt}
          width={1200}
          height={600}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(7_11_20/0.94)_0%,rgb(7_11_20/0.75)_60%,rgb(7_11_20/0.35)_100%)]"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <img
            src="/fundador-ruben.webp"
            srcSet="/fundador-ruben-360.webp 360w, /fundador-ruben-480.webp 480w, /fundador-ruben.webp 640w"
            sizes="(max-width: 640px) 144px, 176px"
            alt={f.photoAlt}
            width={640}
            height={945}
            decoding="async"
            fetchPriority="high"
            className="mx-auto w-36 shrink-0 rounded-2xl object-cover shadow-2xl shadow-black/60 ring-1 ring-amber-400/50 sm:mx-0 sm:w-44"
          />
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">{f.kicker}</p>
            <h1 className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">
              {f.title}
              <OriginFlags origin="ecuador" originLabel={f.flagEcuador} usaLabel={f.flagUsa} />
            </h1>
            <p className="mt-1 text-sm font-semibold text-amber-300 sm:text-base">{f.role}</p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{f.intro}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[f.edu1Title, f.edu2Title, f.pub0Title].map((cred) => (
                <li key={cred} className="fintech-chip fintech-chip-gold">
                  {cred}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Cofundadora (orden de Rubén 2026-12-18): foto real suya y
          bio breve solo con lo declarado por Rubén — administración,
          gestión de talento y logística, estudios en Cerritos
          College, soporte ES/EN y desarrollo estratégico. Sin
          títulos ni empleadores inventados. */}
      <section aria-label={f.cofTitle} className="mt-10">
        <div className="fintech-card p-5 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <img
              src="/cofundadora-betsain.webp"
              srcSet="/cofundadora-betsain-360.webp 360w, /cofundadora-betsain-480.webp 480w, /cofundadora-betsain.webp 640w"
              sizes="(max-width: 640px) 144px, 176px"
              alt={f.cofPhotoAlt}
              width={640}
              height={1040}
              loading="lazy"
              decoding="async"
              className="mx-auto w-36 shrink-0 rounded-2xl object-cover shadow-2xl shadow-black/60 ring-1 ring-amber-400/50 sm:mx-0 sm:w-44"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">{f.cofTitle}</p>
              <h2 className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
                {f.cofName}
                <OriginFlags origin="mexico" originLabel={f.flagMexico} usaLabel={f.flagUsa} />
              </h2>
              <p className="mt-1 text-sm font-semibold text-amber-300 sm:text-base">{f.cofRole}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{f.cofBio}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {[f.cofArea1, f.cofArea2, f.cofArea3, f.cofArea4, f.cofArea5].map((area) => (
                  <li
                    key={area}
                    className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200"
                  >
                    {area}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section aria-label={f.storyTitle} className="mt-10">
        <h2 className="fintech-h2">{f.storyTitle}</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">{f.story1}</p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">{f.story2}</p>
        <blockquote className="mt-4 max-w-3xl border-l-4 border-amber-400 pl-4 text-base font-semibold italic leading-relaxed text-slate-100">
          «{f.storyQuote}»
        </blockquote>
      </section>

      <section aria-label={f.eduTitle} className="mt-10">
        <h2 className="fintech-h2">{f.eduTitle}</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {education.map((e) => (
            <article key={e.title} className="fintech-card p-5">
              <h3 className="text-base font-bold text-slate-50">{e.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{e.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label={f.pubTitle} className="mt-10">
        <h2 className="fintech-h2">{f.pubTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">{f.pubIntro}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PUBLICATIONS.map((pub) => (
            <article key={pub.titleKey} className="fintech-card p-5">
              <h3 className="text-base font-bold text-slate-50">{f[pub.titleKey]}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f[pub.descKey]}</p>
              {pub.href && (
                <a
                  href={pub.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[44px] items-center rounded-lg px-2 py-2 text-sm font-bold text-amber-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                >
                  {f.pubLinkLabel}
                </a>
              )}
            </article>
          ))}
        </div>
      </section>

      <section aria-label={f.expTitle} className="mt-10">
        <h2 className="fintech-h2">{f.expTitle}</h2>
        <ul className="mt-5 space-y-3">
          {experience.map((item) => (
            <li key={item} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-relaxed text-slate-300">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={f.ctaTitle} className="mt-12 text-center">
        <h2 className="fintech-h2">{f.ctaTitle}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">{f.ctaDesc}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?mode=register"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:w-auto"
          >
            {f.ctaPrimary}
          </Link>
          <Link
            href="/herramientas"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-amber-400/50 bg-amber-400/10 px-5 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 sm:w-auto"
          >
            {f.ctaSecondary}
          </Link>
        </div>
      </section>
    </div>
  );
}
