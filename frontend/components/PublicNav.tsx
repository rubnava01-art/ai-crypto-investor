"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageToggle, useLanguage } from "../lib/i18n";
import {
  LOGIN_HREF,
  PUBLIC_MENU_ITEMS,
  REGISTER_HREF,
  accessState,
  isPublicMenuActive,
  type PublicMenuKey,
} from "../lib/publicNav";

/** Menú público (Lote A, 2026-12-16): navegación clara para visitantes.
 * Cinco ítems — Inicio, Herramientas, Aprende gratis, Tienda, Planes — y nada más en
 * el menú: Contacto vive en el pie de página y Recursos deja de ser
 * pestaña (su contenido se reorganiza en lotes posteriores). El acceso
 * es un solo botón «Entrar» (→ /login) más el CTA destacado «Crear
 * cuenta gratis» (→ /login?mode=register, la misma página con el modo
 * registro preseleccionado): ya no hay dos pestañas Registrarse/Login
 * que parezcan llevar a páginas distintas. Con sesión, ambos se
 * sustituyen por un solo «Entrar a la plataforma». En móvil (390px) la marca y los
 * botones de acceso van en la primera fila y el menú baja a una
 * segunda fila con desplazamiento horizontal si no cabe; cada objetivo
 * táctil mide al menos 44 px de alto. No dispara llamadas autenticadas.
 * `variant="onBlue"` adapta los colores al fondo azul de la página de
 * login. La sesión se lee en el cliente (getToken) para no romper el
 * prerender estático. */
export function PublicNav({ variant = "dark" }: { variant?: "dark" | "onBlue" } = {}) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [authed, setAuthed] = useState(false);
  const [registerMode, setRegisterMode] = useState(false);

  useEffect(() => {
    // Master 2026-12-18: el cliente API se importa diferido tras
    // montar (la sesión solo cambia los botones de acceso); el
    // primer pintado público no lo necesita en su bundle.
    let cancelled = false;
    import("../lib/api/client").then(({ getToken }) => {
      if (!cancelled) setAuthed(!!getToken());
    });
    try {
      setRegisterMode(new URLSearchParams(window.location.search).get("mode") === "register");
    } catch {
      setRegisterMode(false);
    }
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const labels: Record<PublicMenuKey, string> = {
    home: t.publicNav.home,
    tools: t.publicNav.tools,
    learn: t.publicNav.learnFree,
    store: t.publicNav.store,
    plans: t.publicNav.plans,
  };
  const access = accessState(pathname, registerMode);

  const onBlue = variant === "onBlue";
  const menuItemClass = (active: boolean) =>
    `flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
      active
        ? onBlue
          ? "bg-white/15 text-white"
          : "bg-amber-400/15 text-amber-300"
        : onBlue
          ? "text-blue-100 hover:bg-white/10 hover:text-white"
          : "text-slate-300 hover:bg-white/5 hover:text-white"
    }`;
  const enterClass = `flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
    access === "login"
      ? onBlue
        ? "border-white/50 bg-white/15 text-white"
        : "border-amber-400/50 bg-amber-400/15 text-amber-300"
      : onBlue
        ? "border-blue-300/40 text-white hover:bg-white/10"
        : "border-slate-700 text-slate-100 hover:bg-white/5 hover:text-white"
  }`;
  const ctaClass = `fintech-btn fintech-btn-primary flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
    access === "register" ? "ring-2 ring-amber-300/70" : ""
  }`;

  return (
    <header
      className={
        onBlue
          ? "sticky top-0 z-40 border-b border-blue-800 bg-blue-800 shadow-[0_8px_24px_rgb(0_0_0/0.35)]"
          : "sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B0F19] shadow-[0_8px_24px_rgb(0_0_0/0.35)]"
      }
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={t.publicNav.brandAria}
          className={`order-1 flex min-h-[44px] shrink-0 items-center text-base font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
            onBlue ? "text-white" : "text-slate-50"
          }`}
        >
          {t.header.brand}
        </Link>
        {/* Acceso: un solo botón Entrar + CTA Crear cuenta gratis; con
            sesión, un solo Entrar a la plataforma. El toggle de idioma
            va fijo junto a ellos, siempre visible (H-21). */}
        <span className="order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:order-3">
          {authed ? (
            <Link href="/" className={ctaClass}>
              {t.publicNav.enterPlatform}
            </Link>
          ) : (
            <>
              <Link
                href={LOGIN_HREF}
                aria-current={access === "login" ? "page" : undefined}
                className={enterClass}
              >
                {t.publicNav.enter}
              </Link>
              <Link
                href={REGISTER_HREF}
                aria-current={access === "register" ? "page" : undefined}
                className={ctaClass}
              >
                {t.publicNav.createFree}
              </Link>
            </>
          )}
          <LanguageToggle />
        </span>
        <nav
          aria-label={t.publicNav.navAria}
          className="fintech-scroll-x order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto sm:order-2 sm:w-auto"
        >
          {PUBLIC_MENU_ITEMS.map((item) => {
            const active = isPublicMenuActive(item.key, pathname);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={menuItemClass(active)}
              >
                {labels[item.key]}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
