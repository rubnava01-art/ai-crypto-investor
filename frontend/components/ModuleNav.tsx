"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { isGuest } from "../lib/api/client";
import { GUEST_MODULES } from "../lib/api/guest";
import { useLanguage } from "../lib/i18n";
import {
  MODULES,
  KEY_BY_HREF,
  PRUEBA_MIN_KEYS,
  FAMILY_ACCENT,
  familyForHref,
  CATEGORIES,
  GROUPS,
  CATEGORY_TITLE_KEY,
  categoryForHref,
} from "../lib/modules";

// Re-exportados para los imports existentes (ModuleShell, PerfilPanel,
// AjustadorPanel, CommandPalette, TerminalPanel): los datos viven en
// lib/modules.tsx desde 2026-12-15.
export {
  MODULES,
  KEY_BY_HREF,
  PRUEBA_MIN_KEYS,
  LANDING_PRESENTATION_HREFS,
  landingModuleKeys,
  FAMILY_ACCENT,
  familyForHref,
  CATEGORIES,
  GROUPS,
  CATEGORY_TITLE_KEY,
  categoryForHref,
  landingModulesByCategory,
} from "../lib/modules";


export function ModuleNav() {
  const pathname = usePathname();
  const { t } = useLanguage();
  // Rol por perfil (corrida 2026-11-23, chat potente + perfiles):
  // GET /api/acceso/perfil devuelve el rol y los módulos que le tocan
  // a esta cuenta (claves = NavKey). Fail-closed: mientras resuelve no
  // se muestra ningún módulo; si /me o el perfil falla, solo el
  // conjunto mínimo de prueba. El backend refuerza cada endpoint: el
  // menú solo deja de prometer lo que no le toca.
  const [role, setRole] = useState<"loading" | "admin" | "prueba" | "cliente" | "invitado">("loading");
  const [modulos, setModulos] = useState<Set<string> | null>(null);
  // Entrada rápida (2026-11-24): el banner "Estás probando sin cuenta"
  // no espera a /api/acceso/perfil. La marca local de invitado
  // (`aci_guest=1`, puesta solo por setGuestToken y borrada al cambiar
  // de sesión) se lee al montar — sin riesgo de hidratación, porque se
  // aplica en un efecto tras el primer pintado — y el banner aparece
  // en el primer segundo, antes de que el perfil resuelva. El menú
  // sigue filtrándose por el perfil del servidor, como antes.
  const [guestLocal, setGuestLocal] = useState(false);
  const [pruebaBannerOff, setPruebaBannerOff] = useState(false);
  useEffect(() => {
    try {
      setPruebaBannerOff(window.sessionStorage.getItem("aci_banner_prueba_off") === "1");
    } catch {
      setPruebaBannerOff(false);
    }
  }, []);
  useEffect(() => {
    setGuestLocal(isGuest());
  }, []);
  const isAdmin = role === "admin";
  const isCliente = role === "cliente";
  // Móvil: todo el menú vive detrás de un único botón "Menú" (2026-11-17):
  // antes las 6 familias + Inicio ocupaban ~400 px antes del contenido.
  const [menuOpen, setMenuOpen] = useState(false);
  // Cerrar el menú móvil al navegar: el contenido del módulo destino es
  // lo primero que se ve, sin hacer scroll.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);
  // Móvil: solo la categoría de la ruta actual empieza abierta.
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    CATEGORIES.forEach((c) => {
      o[c.key] = c.groups.some((gk) => GROUPS.find((g) => g.key === gk)?.hrefs.includes(pathname));
    });
    return o;
  });
  // Sincronizar las categorías colapsables con la ruta: al navegar, abrir
  // la categoría destino sin cerrar las que el usuario abrió a mano.
  useEffect(() => {
    setOpen((prev) => {
      const next = { ...prev };
      CATEGORIES.forEach((c) => {
        if (c.groups.some((gk) => GROUPS.find((g) => g.key === gk)?.hrefs.includes(pathname))) next[c.key] = true;
      });
      return next;
    });
  }, [pathname]);
  // Buscador de módulos (Fase 4, 2026-11-23, solo escritorio): filtra por
  // etiqueta/hint, sin reordenar. La búsqueda ignora acentos y mayúsculas.
  const [query, setQuery] = useState("");
  const norm = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const matchesQuery = useCallback(
    (m: (typeof MODULES)[number]) => {
      const q = norm(query.trim());
      if (!q) return true;
      const navText = t.nav[KEY_BY_HREF[m.href]];
      const label = navText?.label ?? m.label;
      const hint = navText?.hint ?? m.hint;
      return norm(`${label} ${hint}`).includes(q);
    },
    [query, t],
  );
  useEffect(() => {
    let cancelled = false;
    api
      .getPerfil()
      .then((p) => {
        if (cancelled) return;
        // Invitado (Fase 1): el backend devuelve role "invitado" con su
        // conjunto fijo (inicio, estudiar, planes, asistente).
        setRole(p.role === "super_admin" || p.role === "admin" ? "admin" : p.role);
        setModulos(new Set(p.modulos));
      })
      .catch(() => {
        if (cancelled) return;
        // Perfil sin implementar o sin respuesta: conjunto mínimo de
        // prueba, nunca todo el menú (fail-closed). Con sesión de
        // invitado, el conjunto fijo del contrato, no el de prueba.
        if (isGuest()) {
          setRole("invitado");
          setModulos(new Set(GUEST_MODULES));
          return;
        }
        setRole("prueba");
        setModulos(new Set(PRUEBA_MIN_KEYS));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Solo los módulos de `modulos`: lo que no le toca a un perfil no
  // aparece ni como enlace. El filtro adminOnly queda como segunda
  // capa (el perfil ya no debería traerlos para no-admin).
  const visible = useMemo(() => {
    if (!modulos) return [];
    return MODULES.filter((m) => {
      if (!modulos.has(KEY_BY_HREF[m.href])) return false;
      if ("adminOnly" in m && m.adminOnly && !isAdmin) return false;
      return true;
    });
  }, [modulos, isAdmin]);
  const byHref = useMemo(() => new Map(visible.map((m) => [m.href, m])), [visible]);
  // Inicio es un botón independiente, no parte de ninguna familia.
  const inicio = byHref.get("/inicio");
  // Módulo actual para el botón "Menú" en móvil: etiqueta + punto de su
  // familia; si la ruta no está en el menú (p. ej. un manual), la familia.
  const currentModule = byHref.get(pathname);
  const currentAccent = FAMILY_ACCENT[familyForHref(pathname)] ?? FAMILY_ACCENT.invertir;
  const currentLabel = currentModule
    ? (t.nav[KEY_BY_HREF[currentModule.href]]?.label ?? currentModule.label)
    : (t.navGroups[familyForHref(pathname)] ?? familyForHref(pathname));

  const link = useCallback(
    (m: (typeof MODULES)[number]) => {
      const navText = t.nav[KEY_BY_HREF[m.href]];
      const label = navText?.label ?? m.label;
      const hint = navText?.hint ?? m.hint;
      const active = pathname === m.href;
      const accent = FAMILY_ACCENT[familyForHref(m.href)] ?? FAMILY_ACCENT.invertir;
      return (
        <Link
          key={m.href}
          href={m.href}
          aria-current={active ? "page" : undefined}
          // H-13: el hint se oculta en móvil (hidden sm:inline), así que
          // va también como title (toque prolongado) y aria-label
          // (lector de pantalla) con "etiqueta — descripción".
          title={`${label} — ${hint}`}
          aria-label={`${label} — ${hint}`}
          className={
            active
              ? `flex min-h-[2.75rem] items-center gap-2 whitespace-nowrap rounded-lg ${accent.active} px-4 py-2.5 text-sm font-semibold shadow-sm ring-1 ring-inset transition-colors`
              : "flex min-h-[2.75rem] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700/70 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-100"
          }
        >
          {m.icon}
          {label}
          <span className={`hidden text-xs font-normal sm:inline ${active ? accent.hint : "text-slate-400"}`}>
            {hint}
          </span>
        </Link>
      );
    },
    [pathname, t],
  );

  return (
    <nav aria-label={t.header.navAria}>
      {/* Aviso por perfil (2026-11-23): prueba ve el aviso de demo y
          cliente vinculado, el de su portal. Admin/super no ven aviso.
          El aviso de prueba vivía solo en el dashboard (/); ahora lo
          lleva el menú y se ve en todos los módulos. */}
      {(role === "invitado" || (role === "loading" && guestLocal)) && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-700/60 bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-emerald-300"
        >
          {t.guest.banner}{" "}
          <Link href="/login?mode=register" className="font-semibold text-emerald-200 underline">
            {t.guest.bannerCta}
          </Link>
        </div>
      )}
      {role === "prueba" && !pruebaBannerOff && (
        <div
          role="status"
          className="mb-4 flex items-start gap-3 rounded-xl border border-sky-700/60 bg-sky-500/10 px-4 py-3 text-sm leading-relaxed text-sky-300"
        >
          <p className="min-w-0 flex-1">
            <strong className="font-semibold">{t.dashboard.testModeTitle}</strong>{" "}
            {t.dashboard.testModeBody}
          </p>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={() => {
              setPruebaBannerOff(true);
              try {
                window.sessionStorage.setItem("aci_banner_prueba_off", "1");
              } catch {
                // Sin storage: se oculta solo en esta vista.
              }
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sky-200 hover:bg-sky-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
      {isCliente && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-700/60 bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-emerald-300"
        >
          <strong className="font-semibold">{t.dashboard.clientModeTitle}</strong>{" "}
          {t.dashboard.clientModeBody}
        </div>
      )}
      {/* Móvil: un solo botón "Menú" con el módulo actual; el resto del
          menú (Inicio + familias) solo se despliega al tocarlo. */}
      <div className="sm:hidden">
        <button
          type="button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${currentAccent.dot}`} />
            {t.nav.menu}
            <span className="truncate font-normal text-slate-400">{currentLabel}</span>
          </span>
          <span aria-hidden="true" className="shrink-0 text-slate-400">{menuOpen ? "▾" : "▸"}</span>
        </button>
      </div>
      {menuOpen && (
        <div className="mt-2 sm:hidden">
          {/* Inicio: botón independiente siempre visible (móvil y escritorio),
              encima de las familias — nunca dentro de un grupo colapsable. */}
          {inicio && <div className="mb-2 sm:mb-4">{link(inicio)}</div>}
          {/* Buscador en móvil (2026-12-02, F8): el mismo input de
              escritorio, con el mismo query/matchesQuery — en el iPhone
              no había forma de buscar entre los 30 módulos. */}
          <div className="mb-3">
            <input
              data-no-swipe
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.landing.modulesSearchPlaceholder}
              aria-label={t.landing.modulesSearchAria}
              className="fintech-input"
            />
          </div>
          {/* Mientras /me resuelve, indicador neutro (fail-closed): no se
              listan entradas admin ni se habla de "solo lectura"; las entradas
              adminOnly aparecen solo cuando /me confirma admin. */}
          {role === "loading" && (
            <p role="status" className="px-1 py-2 text-xs text-slate-400">
              {t.nav.checkingRole}
            </p>
          )}
          {/* Atajos directos (2026-12-20): el Diplomado completo y el
              Mapa de calor a un toque desde el menú, sin abrir
              categorías. Solo para perfiles con esos módulos. */}
          {modulos && (modulos.has("estudiar") || modulos.has("herramientas")) && (
            <div className="flex flex-wrap gap-2 pb-1">
              {modulos.has("estudiar") && (
                <Link
                  href="/estudiar/diplomado"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-fuchsia-800/70 bg-fuchsia-950/30 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/60"
                >
                  {t.diplomado.chipNav}
                </Link>
              )}
              {modulos.has("herramientas") && (
                <Link
                  href="/herramientas/mapa-calor-publicitario"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-emerald-800/70 bg-emerald-950/30 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                >
                  {t.herramientas.mapaCalorTitle}
                </Link>
              )}
            </div>
          )}
          {/* Móvil: categorías colapsables (Fase 4): las 6 familias se
              presentan bajo las 4 categorías + Sistema aparte. */}
          <div className="space-y-2">
            {CATEGORIES.map((cat) => {
              const groups = cat.groups
                .map((gk) => GROUPS.find((g) => g.key === gk))
                .filter((g): g is (typeof GROUPS)[number] => !!g)
                .map((g) => ({
                  g,
                  items: g.hrefs
                    .map((h) => byHref.get(h))
                    .filter((m): m is (typeof MODULES)[number] => !!m)
                    .filter(matchesQuery),
                }))
                .filter(({ items }) => items.length > 0);
              if (groups.length === 0) return null;
              const isOpen = !!open[cat.key] || query.trim() !== "";
              const catLabel = t.landing[CATEGORY_TITLE_KEY[cat.key]] ?? cat.key;
              const accent = FAMILY_ACCENT[cat.groups[0]] ?? FAMILY_ACCENT.invertir;
              return (
                <div key={cat.key} className="overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen((prev) => ({ ...prev, [cat.key]: !prev[cat.key] }))}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 ${accent.ring}`}
                  >
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${accent.dot}`} />
                      {catLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-3 p-2 pt-0">
                      {groups.map(({ g, items }) => (
                        <div key={g.key}>
                          {groups.length > 1 && (
                            <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                              {t.navGroups[g.key] ?? g.key}
                            </p>
                          )}
                          <div className="flex flex-col gap-2">{items.map(link)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {query.trim() !== "" &&
            !CATEGORIES.some((cat) =>
              cat.groups.some((gk) =>
                GROUPS.find((g) => g.key === gk)?.hrefs.some((h) => {
                  const m = byHref.get(h);
                  return m ? matchesQuery(m) : false;
                }),
              ),
            ) && (
              <p role="status" className="px-1 py-2 text-sm text-slate-400">
                {t.landing.modulesSearchNoResults}
              </p>
            )}
        </div>
      )}
      {/* Escritorio: buscador + Inicio + categorías seccionadas, todo visible. */}
      <div className="hidden sm:block">
        {inicio && <div className="mb-2 sm:mb-4">{link(inicio)}</div>}
        {role === "loading" && (
          <p role="status" className="px-1 py-2 text-xs text-slate-400">
            {t.nav.checkingRole}
          </p>
        )}
        <div className="mb-4">
          <input
            data-no-swipe
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.landing.modulesSearchPlaceholder}
            aria-label={t.landing.modulesSearchAria}
            className="fintech-input max-w-sm"
          />
        </div>
        <div className="space-y-5">
          {CATEGORIES.map((cat) => {
            const groups = cat.groups
              .map((gk) => GROUPS.find((g) => g.key === gk))
              .filter((g): g is (typeof GROUPS)[number] => !!g)
              .map((g) => ({
                g,
                items: g.hrefs
                  .map((h) => byHref.get(h))
                  .filter((m): m is (typeof MODULES)[number] => !!m)
                  .filter(matchesQuery),
              }))
              .filter(({ items }) => items.length > 0);
            if (groups.length === 0) return null;
            const catLabel = t.landing[CATEGORY_TITLE_KEY[cat.key]] ?? cat.key;
            const accent = FAMILY_ACCENT[cat.groups[0]] ?? FAMILY_ACCENT.invertir;
            return (
              <section key={cat.key} aria-label={catLabel}>
                <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
                  <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${accent.dot}`} />
                  {catLabel}
                </h2>
                <div className="space-y-3">
                  {groups.map(({ g, items }) => (
                    <div key={g.key}>
                      {groups.length > 1 && (
                        <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                          {t.navGroups[g.key] ?? g.key}
                        </h3>
                      )}
                      <div className="flex flex-wrap gap-2">{items.map(link)}</div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
          {query.trim() !== "" &&
            !CATEGORIES.some((cat) =>
              cat.groups.some((gk) =>
                GROUPS.find((g) => g.key === gk)?.hrefs.some((h) => {
                  const m = byHref.get(h);
                  return m ? matchesQuery(m) : false;
                }),
              ),
            ) && (
              <p role="status" className="px-1 py-2 text-sm text-slate-400">
                {t.landing.modulesSearchNoResults}
              </p>
            )}
        </div>
      </div>
    </nav>
  );
}
