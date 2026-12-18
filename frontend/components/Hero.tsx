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
  /** Tagline de marca bajo el subtítulo (narrativa 2026-12-16):
   * «Menos herramientas. Más conocimiento. Mejores decisiones.» */
  tagline?: string;
  /** Arte de fondo del héroe (Canva, narrativa 2026-12-16): imagen
   * decorativa WebP ligera sobre los degradados CSS existentes, con
   * variante móvil. Sin personas ni texto: el mensaje va en el texto. */
  bgImage?: { src: string; srcSm: string; alt: string };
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
  tagline,
  bgImage,
  children,
}: HeroProps) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-white/[0.06] bg-[#0A0E1A] shadow-[0_24px_80px_-24px_rgb(0_0_0/0.7)] px-5 py-7 sm:py-16 sm:px-12">
      {/* Filete dorado superior (portada elegante, 2026-12-17): un
          acento fino de marca sin saturar la composición. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(245_158_11/0.55),rgb(244_114_182/0.35),transparent)]"
      />
      {/* Fondo humano (lote B, 2026-12-16, pedido de Rubén: la página
          se veía "frontend de IA" y le faltaba un fondo que
          humanice): luz cálida ámbar/rosa sobre la base azul de la
          escuela de IA + grano fino de puntos, todo en CSS (sin
          imágenes pesadas, sin bajar el contraste del texto). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(56rem_24rem_at_12%_-8rem,rgb(245_158_11/0.16),transparent_62%),radial-gradient(48rem_20rem_at_88%_-4rem,rgb(244_114_182/0.10),transparent_60%),radial-gradient(60rem_22rem_at_50%_-6rem,rgb(148_163_184/0.08),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.2] bg-[radial-gradient(rgb(255_255_255/0.05)_1px,transparent_1px)] [background-size:24px_24px]"
      />
      {bgImage ? (
        <>
          {/* Arte de Canva (escalones cálidos ascendentes): decorativo,
              con velo azul a la izquierda para que el titular conserve
              contraste AA sobre la zona oscura de la imagen. */}
          <img
            src={bgImage.src}
            srcSet={`${bgImage.srcSm} 800w, ${bgImage.src} 1600w`}
            sizes="(max-width: 640px) 800px, 1600px"
            alt={bgImage.alt}
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(7_11_20/0.88)_0%,rgb(7_11_20/0.55)_55%,rgb(7_11_20/0.15)_100%)]"
          />
        </>
      ) : null}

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
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {eyebrow ? (
              <>
                <span aria-hidden="true" className="h-px w-8 bg-amber-400/70" />
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-300">
                  {eyebrow}
                </p>
              </>
            ) : null}
          </div>
          {/* Titular elegante (2026-12-17): jerarquía refinada con
              balanceo y un degradado cálido sutil en el texto, sin
              bajar el contraste (slate-50 → ámbar claro sobre navy). */}
          <h1 className="max-w-3xl text-balance bg-[linear-gradient(100deg,#f8fafc_55%,#fcd34d_130%)] bg-clip-text text-[2.35rem] font-extrabold leading-[1.02] tracking-[-0.02em] text-transparent sm:text-6xl lg:text-[3.9rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
          {tagline ? (
            <p className="mt-5 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-200">
              {tagline.split("·").map((part, i, arr) => (
                <span key={part} className="inline-flex items-center gap-2">
                  <span>{part.trim()}</span>
                  {i < arr.length - 1 ? (
                    <span aria-hidden="true" className="text-amber-400">·</span>
                  ) : null}
                </span>
              ))}
            </p>
          ) : null}
          {/* Doble CTA con el sistema de botones: primario sólido de
              marca, secundario glass con borde sutil. En móvil (390 px)
              ocupan todo el ancho para un objetivo táctil cómodo; en
              escritorio vuelven a su ancho natural. */}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={primaryHref} className="fintech-btn fintech-btn-primary w-full justify-center sm:w-auto px-7 py-3.5 text-[15px] [border-radius:999px]">
              {primaryLabel}
            </Link>
            {secondaryButton ??
              (secondaryLabel && secondaryHref ? (
                <Link href={secondaryHref} className="fintech-btn fintech-btn-secondary w-full justify-center sm:w-auto px-7 py-3.5 text-[15px] [border-radius:999px]">
                  {secondaryLabel}
                </Link>
              ) : null)}
          </div>
          {tryLine || simNote || simBadge ? (
            <div className="mt-5 max-w-xl space-y-1.5 border-t border-white/[0.07] pt-4">
              {tryLine ? (
                <p className="text-sm font-medium leading-relaxed text-slate-300">{tryLine}</p>
              ) : null}
              {simNote || simBadge ? (
                <p className="text-[13px] font-medium leading-relaxed text-amber-300/90">
                  {simNote}
                  {simNote && simBadge ? " " : null}
                  {simBadge ? <span className="font-bold">{simBadge}</span> : null}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {children ? (
          <div className="fintech-card fintech-glass order-2 min-w-0 p-5 sm:p-6">{children}</div>
        ) : null}
      </div>
    </section>
  );
}
