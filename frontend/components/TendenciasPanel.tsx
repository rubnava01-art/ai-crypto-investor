"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type TrendResearch, type TrendSearch } from "../lib/api";
import { Panel } from "./Panel";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-2 focus-visible:ring-emerald-500/40";

const linkBtnCls =
  "flex items-center justify-between gap-2 rounded-lg border border-zinc-700 px-3 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50";

/** Tendencias: investiga palabras clave para tendencias y campañas.
 * Las preguntas son sugerencias REALES de autocompletado de Google
 * (no volúmenes ni puntajes inventados). Google Trends, AnswerThePublic
 * y Facebook Ad Library no tienen API pública gratuita: los botones
 * abren esas herramientas con la palabra ya puesta (enlaces externos,
 * no datos dentro de la plataforma). */
export function TendenciasPanel() {
  const isCancelled = useCancelled();
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const [keyword, setKeyword] = useState("");
  const [result, setResult] = useState<TrendResearch | null>(null);
  const [recent, setRecent] = useState<TrendSearch[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRecent = useCallback(async () => {
    try {
      const _load1 = await api.listTrendSearches();
      if (isCancelled()) return;
      setRecent(_load1);
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  const research = async (e: React.FormEvent) => {
    e.preventDefault();
    const kw = keyword.trim();
    if (!kw) return;
    setBusy(true);
    setError(null);
    try {
      const data = await api.researchTrends(kw);
      setResult(data);
      await loadRecent();
    } catch (err) {
      setError(t.tendencias.errResearch);
    } finally {
      setBusy(false);
    }
  };

  const enc = result ? encodeURIComponent(result.keyword) : "";
  const deepLinks = result
    ? [
        {
          label: "Google Trends",
          hint: t.tendencias.trendsHint,
          href: `https://trends.google.com/trends/explore?q=${enc}&hl=es`,
        },
        {
          label: "Facebook Ad Library",
          hint: t.tendencias.adsHint,
          href: `https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=US&q=${enc}`,
        },
        {
          label: "AnswerThePublic",
          hint: t.tendencias.atpHint,
          href: "https://answerthepublic.com/",
        },
      ]
    : [];

  const renderGroup = (title: string, items: string[]) => (
    <div>
      <p className="mb-2 text-sm font-semibold text-zinc-100">
        {title} <span className="font-normal text-zinc-400">({items.length})</span>
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-400">{t.tendencias.emptyGroup}</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((q) => (
            <li key={q} className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200">
              {q}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <Panel title={t.tendencias.panelTitle} badge={<span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">{t.tendencias.badge}</span>}>
        <p className="mb-3 text-xs leading-relaxed text-zinc-400">
          {t.tendencias.intro}
        </p>
        <form onSubmit={research} className="flex flex-col gap-2 sm:flex-row">
          <input aria-label={t.tendencias.topicAria}
            className={inputCls}
            placeholder={t.tendencias.topicPlaceholder}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={busy || !keyword.trim()}
            className="shrink-0 rounded-lg bg-emerald-700 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-50"
          >
            {busy ? t.tendencias.researchBusy : t.tendencias.research}
          </button>
        </form>
        {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
      </Panel>

      {result && (
        <>
          {result.warning && (
            <p className="rounded-lg border border-amber-900/60 bg-amber-950/40 px-3 py-2 text-sm text-amber-300">
              {result.warning}
            </p>
          )}
          <Panel title={t.tendencias.resultsTitle.replace("{palabra}", result.keyword)}>
            <p className="mb-3 text-xs leading-relaxed text-zinc-400">{result.source_note}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {renderGroup(t.tendencias.groupEs, result.es)}
              {renderGroup(t.tendencias.groupEn, result.en)}
            </div>
          </Panel>

          <Panel title={t.tendencias.toolsTitle}>
            <p className="mb-3 text-xs leading-relaxed text-zinc-400">
              {t.tendencias.toolsIntro}
            </p>
            <div className="space-y-3">
              {deepLinks.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={linkBtnCls}>
                  <span>
                    {l.label}
                    <span className="block text-xs font-normal text-zinc-400">{l.hint}</span>
                  </span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </Panel>
        </>
      )}

      {/* Contador (2026-11-30): la lista está limitada a las 20
          búsquedas recientes del usuario; el badge muestra cuántas hay. */}
      <Panel
        title={t.tendencias.recentTitle}
        badge={<span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">{recent.length}</span>}
      >
        {recent.length === 0 ? (
          <p className="text-sm text-zinc-400">{t.tendencias.emptyRecent}</p>
        ) : (
          <ul className="space-y-1.5">
            {recent.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setKeyword(r.keyword)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {r.keyword}
                  <span className="ml-2 text-xs text-zinc-400">
                    {r.created_at ? new Date(r.created_at).toLocaleDateString(locale, { day: "numeric", month: "short" }) : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
