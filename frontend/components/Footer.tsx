"use client";

import Link from "next/link";
import { useLanguage } from "../lib/i18n";

const LINK_CLASS =
  "inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-slate-300 underline-offset-2 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60";

/** Pie público (pulido pro 2026-12-21): misma información y los
 * mismos textos de siempre, con estructura profesional — marca y
 * aviso a la izquierda, navegación en dos columnas etiquetadas a
 * la derecha y cierre con filete dorado. Antes era una columna
 * centrada de enlaces sueltos en text-xs. */
export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="mt-12 border-t border-slate-800/80 bg-fintech-header/60">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-[1fr_auto_auto] sm:gap-12">
          <div className="min-w-0">
            <p className="flex items-center text-base font-bold tracking-tight text-slate-50">
              <span aria-hidden="true" className="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-fintech-sm bg-amber-400 text-sm font-extrabold text-slate-950">G</span>
              {t.header.brand}
            </p>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-400 [text-wrap:balance]">
              {t.footer.disclaimer}
            </p>
          </div>
          {/* Lote A (2026-12-16): Contacto salió del menú principal y
              vive aquí, junto a Aprende gratis y Recursos, para que
              cada destino siga a un toque sin saturar la navegación. */}
          <nav aria-label={t.footer.exploreLabel} className="flex flex-col items-start">
            <p aria-hidden="true" className="fintech-eyebrow-gold px-2">{t.footer.exploreLabel}</p>
            <Link href="/aprende" className={LINK_CLASS}>
              {t.publicNav.learnFree}
            </Link>
            <Link href="/recursos" className={LINK_CLASS}>
              {t.publicNav.resources}
            </Link>
            <Link href="/contacto" className={LINK_CLASS}>
              {t.publicNav.contact}
            </Link>
            <Link href="/sobre-el-fundador" className={LINK_CLASS}>
              {t.footer.founder}
            </Link>
          </nav>
          {/* Fase 2 mejoras-v1, tareas 1 y 3: textos legales públicos
              (borradores): términos, privacidad, cookies y reembolsos. */}
          <nav aria-label={t.footer.legalLabel} className="flex flex-col items-start">
            <p aria-hidden="true" className="fintech-eyebrow-gold px-2">{t.footer.legalLabel}</p>
            <Link href="/legal/terminos" className={LINK_CLASS}>
              {t.footer.terms}
            </Link>
            <Link href="/legal/privacidad" className={LINK_CLASS}>
              {t.footer.privacy}
            </Link>
            <Link href="/legal/cookies" className={LINK_CLASS}>
              {t.footer.cookies}
            </Link>
            {/* Fase 2 mejoras-v1, tarea 3: reembolsos y cancelación. */}
            <Link href="/legal/reembolsos" className={LINK_CLASS}>
              {t.footer.refunds}
            </Link>
          </nav>
        </div>
        <div aria-hidden="true" className="mt-8 h-px bg-[linear-gradient(90deg,transparent,rgb(245_158_11/0.5),transparent)]" />
      </div>
    </footer>
  );
}
