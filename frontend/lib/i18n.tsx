"use client";

import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import { dictEsCore, ES_APP_KEYS } from "./i18n/es-core";
import type { Dictionary, Lang, NavKey } from "./i18n/types";

export type { Dictionary, Lang, NavKey } from "./i18n/types";

const STORAGE_KEY = "aci_lang";

type LanguageCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dictionary;
};

const Ctx = createContext<LanguageCtx | null>(null);

/** Proveedor de idioma (Fase 4 + F-5 con fallback, 2026-12-17).
 *
 * El intento F-5 de 2026-11-14 se revirtió porque el provider no
 * renderizaba hijos sin diccionario y el SSR salía en blanco. Este
 * diseño lo corrige con fallback embebido: el núcleo público del
 * diccionario español (shell, landing, login, tienda, planes,
 * herramientas y demás páginas públicas) viaja en el bundle
 * principal y cubre el primer pintado SSR completo; los namespaces
 * de paneles autenticados se cargan con import() tras montar y se
 * fusionan. Mientras llegan, cada namespace app es un Proxy que
 * devuelve "" — los paneles solo se montan tras resolver la sesión,
 * y ningún acceso revienta. El inglés sigue cargando bajo demanda
 * al elegir EN. Las cadenas son byte-idénticas a antes. */
const EMPTY_NS: Record<string, string> = new Proxy(
  {},
  { get: () => "" },
);

function buildEsDict(app: Record<string, unknown> | null): Dictionary {
  const merged: Record<string, unknown> = { ...dictEsCore };
  for (const key of ES_APP_KEYS) {
    merged[key] = (app?.[key] as Record<string, string> | undefined) ?? EMPTY_NS;
  }
  return merged as Dictionary;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");
  const [dictEn, setDictEn] = useState<Dictionary | null>(null);
  const [dictEsApp, setDictEsApp] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    // Velocidad #136 (2026-12-25): el diccionario de paneles
    // autenticados (~149 KB fuente) ya no compite con el primer
    // pintado de las páginas públicas: se pide en idle del navegador
    // (o a los 1.5 s como máximo). Los paneles solo se montan tras
    // resolver la sesión y el fallback EMPTY_NS cubre la espera.
    let cancelled = false;
    const load = () => {
      import("./i18n/es-app")
        .then((m) => {
          if (!cancelled) setDictEsApp(m.dictEsApp as Record<string, unknown>);
        })
        .catch(() => {
          // Sin chunk app: los paneles muestran "" hasta el próximo
          // intento de navegación; el núcleo público nunca se rompe.
        });
    };
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(load, { timeout: 1500 });
    } else {
      timer = setTimeout(load, 1500);
    }
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  const dictEs = useMemo(() => buildEsDict(dictEsApp), [dictEsApp]);

  const loadEn = useCallback(async () => {
    if (dictEn) return;
    try {
      const m = await import("./i18n/en");
      setDictEn(m.dictEn);
    } catch {
      // Sin diccionario EN: se queda en español, nunca en pantalla vacía.
    }
  }, [dictEn]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "es" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
        if (saved === "en") void loadEn();
      }
    } catch {
      // Sin acceso a localStorage (modo privado, etc.): se queda en español.
    }
  }, [loadEn]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // Sin persistencia, el cambio igual aplica a la sesión actual.
    }
    document.documentElement.lang = l;
    if (l === "en") void loadEn();
  };

  const t = lang === "en" ? (dictEn ?? dictEs) : dictEs;
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLanguage(): LanguageCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLanguage debe usarse dentro de <LanguageProvider>");
  return ctx;
}

/** Interruptor ES/EN del encabezado: dos botones siempre visibles, el
 * activo resaltado en verde. No navega ni recarga: cambia el idioma de
 * toda la plataforma en el acto y lo guarda para la próxima visita. */
export function LanguageToggle() {
  const { lang, setLang, t } = useLanguage();
  const opts: { code: Lang; short: string }[] = [
    { code: "es", short: "ES" },
    { code: "en", short: "EN" },
  ];
  return (
    <div
      role="group"
      aria-label={t.header.language}
      className="flex items-center overflow-hidden rounded-lg border border-zinc-700"
    >
      {opts.map((o) => {
        const active = lang === o.code;
        return (
          <button
            key={o.code}
            type="button"
            aria-pressed={active}
            aria-label={o.code === "es" ? "ES — Español" : "EN — English"}
            onClick={() => setLang(o.code)}
            className={`min-h-[44px] px-3 py-2.5 text-xs font-bold ${
              active ? "bg-emerald-700 text-white" : "text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {o.short}
          </button>
        );
      })}
    </div>
  );
}
