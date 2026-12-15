// Hero de alto impacto — rediseño fintech (2026-11-14, Agente 1).
// Presentacional: todo el texto llega por props (i18n en el llamador).
// `children` es un slot opcional de tarjeta a la derecha: hasta el
// 2026-12-15 la home le pasaba la calculadora de interés compuesto;
// con la home breve (orden de Rubén, 2026-12-15) la calculadora vive
// en su página pública /herramientas/calculadora-interes-compuesto y
// el héroe va en una sola columna, sin hueco a la derecha.
import Link from "next/link";
import type { ReactNode } from "react";

export type HeroProps = {
  eyebrow?: string;
  /** Etiqueta de simulación (Fase 2, 2026-11-23): texto ámbar junto al
   * disclaimer bajo los CTAs, nunca pastilla encima del título. */
  simBadge?: string;
  /** Disclaimer de simulación bajo los CTAs (texto existente, sube de posición). */
  simNote?: string;
  title: string;
  subtitle?: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  /** Si se pasa, sustituye al enlace secundario (p. ej. el botón de
   * prueba sin registro, que abre el reto matemático en vez de navegar). */
  secondaryButton?: ReactNode;
  /** Línea directa bajo los CTAs (2026-12-15, orden de Rubén): invita a
   * probar el sistema registrándose, con la prueba de 14 días y la
   * opción sin registro. Texto honesto, sin promesas. */
  tryLine?: string;
  children?: ReactNode;
};

export function Hero({
  eyebrow,
  simBadge,
  simNote,
  title,
  subtitle,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  secondaryButton,
  tryLine,
  children,
}: HeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#030712] py-8 sm:py-24">
      {/* Luz de estudio (estética 2026-12-03): UNA luz cenital suave
          centrada arriba, sin glows de color (el esmeralda + azul
          anterior era el look genérico IA). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_22rem_at_50%_-6rem,rgb(148_163_184/0.10),transparent_65%)]"
      />

      <div
        className={
          children
            ? "relative grid grid-cols-1 items-start gap-8 lg:grid-cols-2"
            : "relative grid grid-cols-1 items-start gap-8 lg:max-w-3xl"
        }
      >
        {/* 2026-12-15 (orden de Rubén: que la gente se registre para
            probar el sistema): en móvil el texto y los CTA van primero
            y la calculadora después; antes la tarjeta de la calculadora
            empujaba los botones fuera de la primera pantalla. */}
        <div className="order-1 min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {eyebrow ? (
              <p className="fintech-eyebrow">{eyebrow}</p>
            ) : null}
          </div>
          {/* Titular masivo, móvil primero: 36px a 390px, 48px en sm,
              60px en escritorio. Sin desbordamiento: tracking ajustado
              y palabras largas con balanceo. */}
          <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-50 sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
          {/* Doble CTA con el sistema de botones: primario sólido de
              marca, secundario glass con borde sutil. En móvil (390 px)
              ocupan todo el ancho para un objetivo táctil cómodo; en
              escritorio vuelven a su ancho natural. */}
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
            <Link href={primaryHref} className="fintech-btn fintech-btn-primary w-full justify-center sm:w-auto">
              {primaryLabel}
            </Link>
            {secondaryButton ??
              (secondaryLabel && secondaryHref ? (
                <Link href={secondaryHref} className="fintech-btn fintech-btn-secondary w-full justify-center sm:w-auto">
                  {secondaryLabel}
                </Link>
              ) : null)}
          </div>
          {tryLine ? (
            <p className="mt-4 max-w-2xl text-sm font-medium leading-relaxed text-slate-300">
              {tryLine}
            </p>
          ) : null}
          {simNote || simBadge ? (
            <p className="mt-4 max-w-2xl text-sm font-medium leading-relaxed text-amber-400">
              {simNote}
              {simNote && simBadge ? " " : null}
              {simBadge ? <span className="font-bold">{simBadge}</span> : null}
            </p>
          ) : null}
        </div>

        {children ? (
          <div className="fintech-card fintech-glass order-2 min-w-0 p-5 sm:p-6">{children}</div>
        ) : null}
      </div>
    </section>
  );
}
