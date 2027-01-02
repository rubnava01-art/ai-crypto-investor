"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { api, ApiError, displaySourceName, type CoinPrice } from "../lib/api";
import { ageInMinutes, formatDateTimeTz } from "../lib/dates";
import { Panel } from "./Panel";
import { useLanguage } from "../lib/i18n";
import { useCancelled } from "../lib/useLoad";
import { apiErrorText } from "./ui";
import { applyFreshnessTick, applyLiveTick } from "../lib/marketTick";
import { MetricCard } from "./MetricCard";
import { SimulacionAviso } from "./SimulacionAviso";
import { MetricCardSkeleton } from "./Skeleton";

// URL del WebSocket público de Kraken por variable de entorno (Fase 4,
// FE12), con el valor actual como fallback y aviso ruidoso si falta (sin
// fallar en producción: el fallback sigue funcionando).
export const KRAKEN_WS_URL = process.env.NEXT_PUBLIC_KRAKEN_WS_URL ?? "wss://ws.kraken.com";
if (typeof window !== "undefined" && !process.env.NEXT_PUBLIC_KRAKEN_WS_URL) {
  console.warn("[market] NEXT_PUBLIC_KRAKEN_WS_URL no definida: usando wss://ws.kraken.com.");
}

// Un tick WS se considera fresco durante ~60s (mismo umbral que el stale
// del REST): pasado ese tiempo, el precio en vivo se atenúa y la nota de
// pie recibe el mismo tratamiento stale que el REST (FE4).
const WS_FRESH_MS = 60_000;

const COIN_STYLE: Record<string, { bg: string; glyph: string }> = {
  BTC: { bg: "#F7931A", glyph: "₿" },
  ETH: { bg: "#627EEA", glyph: "Ξ" },
  USDT: { bg: "#26A17B", glyph: "₮" },
  BNB: { bg: "#F0B90B", glyph: "⬢" },
};

// Kraken WS v1 usa XBT para BTC en los nombres de par.
const PAIR_TO_SYMBOL: Record<string, string> = {
  "XBT/USD": "BTC",
  "ETH/USD": "ETH",
  "USDT/USD": "USDT",
  "BNB/USD": "BNB",
};

function Sparkline({ data, up }: { data: number[]; up: boolean }) {
  if (data.length < 2) return <span className="text-xs text-slate-400">—</span>;
  const w = 96;
  const h = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`)
    .join(" ");
  const color = up ? "#10b981" : "#f43f5e";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function MarketPanel() {
  const [prices, setPrices] = useState<CoinPrice[] | null>(null);
  const [meta, setMeta] = useState<{ source: string; updated: string; stale: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState<Record<string, { price: number; at: number }>>({});
  const [wsLive, setWsLive] = useState(false);
  // Reloj para reevaluar la frescura de los ticks aunque no lleguen nuevos.
  const [now, setNow] = useState(() => Date.now());
  // Espejo del último tick guardado para el tictac de frescura sin
  // depender del estado en el intervalo (2026-12-31, velocidad).
  const lastTickAtRef = useRef(0);
  useEffect(() => {
    lastTickAtRef.current = Math.max(0, ...Object.values(live).map((v) => v.at));
  }, [live]);
  const { t, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const isCancelled = useCancelled();
  const restAbortRef = useRef<AbortController | null>(null);
  // P2-1 (2026-11-13): si la primera carga ya fue, los sondeos de fondo
  // no tocan el botón — el spinner solo aparece en la primera carga y
  // en el clic manual de Actualizar.
  const loadedOnceRef = useRef(false);

  const load = useCallback(async (foreground = false) => {
    restAbortRef.current?.abort();
    const ctrl = new AbortController();
    restAbortRef.current = ctrl;
    const showLoading = foreground || !loadedOnceRef.current;
    if (showLoading) setLoading(true);
    try {
      const r = await api.marketPrices({ signal: ctrl.signal });
      if (isCancelled() || ctrl.signal.aborted) return;
      setPrices(r.prices);
      setMeta({ source: r.source, updated: r.updated_utc, stale: r.stale });
      setError(null);
      loadedOnceRef.current = true;
    } catch (e) {
      if (ctrl.signal.aborted || isCancelled()) return;
      if (!(e instanceof ApiError)) setError(t.market.loadFailed);
      else if (e.status === 503) setError(t.market.unavailable);
      else setError(apiErrorText(e, t));
    } finally {
      // Solo la carga vigente apaga el estado: una carga abortada por
      // un clic nuevo no debe apagar el "Actualizando…" de la nueva.
      if (restAbortRef.current === ctrl) setLoading(false);
    }
  }, [isCancelled, t]);

  useEffect(() => {
    load();
    // Como el Chat (optimización 2026-10-28): con la pestaña oculta el
    // sondeo REST de 60s no aporta nada — los ticks del WebSocket ya
    // mantienen el precio en vivo al volver — y solo gasta peticiones.
    const t = setInterval(() => {
      if (document.hidden) return;
      load();
    }, 60_000);
    // Reevaluar frescura cada 15s: un tick deja de ser fresco a los 60s
    // aunque no llegue ningún evento nuevo que dispare un render.
    // applyFreshnessTick conserva la hora anterior si el estado
    // fresco/obsoleto no cambió: sin re-render cada 15 s en vano.
    const freshness = setInterval(
      () => setNow((prev) => applyFreshnessTick(prev, Date.now(), lastTickAtRef.current, WS_FRESH_MS)),
      15_000,
    );

    // Ticks en tiempo real directo del WebSocket público de Kraken (sin clave),
    // con reconexión automática con backoff exponencial si la conexión cae.
    let ws: WebSocket | null = null;
    let retryDelay = 2_000;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const sock = new WebSocket(KRAKEN_WS_URL);
      ws = sock;
      sock.onopen = () => {
        retryDelay = 2_000; // la conexión funcionó: reiniciar el backoff
        setWsLive(true);
        sock.send(
          JSON.stringify({
            event: "subscribe",
            pair: Object.keys(PAIR_TO_SYMBOL),
            subscription: { name: "ticker" },
          })
        );
      };
      sock.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string);
          if (Array.isArray(msg) && msg.length >= 4 && msg[2] === "ticker") {
            const sym = PAIR_TO_SYMBOL[msg[3] as string];
            const price = parseFloat(msg[1]?.c?.[0]);
            if (sym && Number.isFinite(price)) {
              setLive((prev) => applyLiveTick(prev, sym, price, Date.now()));
            }
          }
        } catch {
          /* ignorar frames malformados */
        }
      };
      const down = () => {
        setWsLive(false);
        // onerror llega antes que onclose: programar un solo reintento
        if (!unmounted && retryTimer === null) {
          retryTimer = setTimeout(() => {
            retryTimer = null;
            connect();
          }, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30_000);
        }
      };
      sock.onerror = down;
      sock.onclose = down;
    };
    connect();

    return () => {
      unmounted = true;
      clearInterval(t);
      clearInterval(freshness);
      restAbortRef.current?.abort();
      if (retryTimer) clearTimeout(retryTimer);
      try {
        ws?.close();
      } catch {
        /* ya cerrado */
      }
    };
  }, [load]);

  // Frescura WS: conectado Y con al menos un tick reciente. Si no, el
  // panel vuelve al mismo tratamiento stale que el REST (nota ámbar) y los
  // precios en vivo se atenúan en vez de mostrarse como actuales.
  const lastTickAt = Math.max(0, ...Object.values(live).map((v) => v.at));
  const wsFresh = wsLive && lastTickAt > 0 && now - lastTickAt <= WS_FRESH_MS;
  const liveBadge = wsFresh ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
      <span className="relative flex h-2 w-2">
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      {t.market.live}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-400">
      {t.market.updating}
    </span>
  );

  // Formato de precio compartido por MetricCard y por la lista detallada.
  const fmtPrice = (price: number | null | undefined) =>
    price == null
      ? "—"
      : `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: price < 10 ? 4 : 2 })}`;

  return (
    <Panel title={t.market.title} badge={liveBadge}>
      <SimulacionAviso />
      {error && <p role="alert" className="py-6 text-center text-sm leading-relaxed text-amber-400">{error}</p>}
      {/* Franja de MetricCards con los precios reales (REST o tick WS en
          vivo): mismo dato que la lista detallada, en formato tarjeta.
          Mientras carga, skeletons con la misma forma; en error, el
          aviso de arriba (sin skeletons ni tarjetas vacías). */}
      {!error && !prices && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label={t.market.loadingPrices}>
          {[0, 1, 2, 3].map((i) => (
            <MetricCardSkeleton key={i} ariaLabel={t.misc.loadingAria} />
          ))}
          <span className="sr-only">{t.market.loadingPrices}</span>
        </div>
      )}
      {prices && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {prices.map((c) => {
              // MetricCard muestra `change` en crudo: redondear a 2
              // decimales para no enseñar "+2.345678".
              const change = c.change_24h_pct == null ? null : Math.round(c.change_24h_pct * 100) / 100;
              const liveEntry = live[c.symbol];
              return (
                <MetricCard
                  key={c.symbol}
                  label={c.name}
                  value={fmtPrice(liveEntry?.price ?? c.price_usd)}
                  change={change}
                  changeLabel="% · 24 h"
                  tone={change == null ? "neutral" : change >= 0 ? "up" : "down"}
                  loading={loading && !prices}
                  loadingAriaLabel={t.misc.loadingAria}
                />
              );
            })}
          </div>
          <div aria-hidden="true" className="mt-5 flex items-center justify-between border-b border-white/5 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>{t.market.colAsset}</span>
            <span>{t.market.colPrice24h}</span>
          </div>
          <ul className="divide-y divide-white/5">
          {prices.map((c) => {
            const style = COIN_STYLE[c.symbol] ?? { bg: "#52525b", glyph: c.symbol.slice(0, 1) };
            const up = (c.change_24h_pct ?? 0) >= 0;
            const liveEntry = live[c.symbol];
            const liveFresh = wsFresh && liveEntry !== undefined;
            const price = liveEntry?.price ?? c.price_usd;
            const priceStale = liveEntry !== undefined && !liveFresh;
            return (
              <li key={c.symbol} className="flex items-center gap-3 py-3.5 sm:gap-4">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"
                  style={{ backgroundColor: style.bg }}
                  aria-hidden
                >
                  {style.glyph}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-slate-100">{c.name}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-400">{c.symbol}</p>
                </div>
                <div className="hidden sm:block">
                  <Sparkline data={c.sparkline_24h} up={up} />
                </div>
                <div className="w-[7.5rem] shrink-0 text-right sm:w-36">
                  <p className={`text-base font-semibold tabular-nums ${priceStale ? "text-slate-400 opacity-60" : "text-slate-100"}`} title={priceStale ? t.reliability.stalePrice : liveFresh ? t.market.liveNote : undefined}>
                    {liveFresh && (
                      <>
                        <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400 align-middle" />
                        <span className="sr-only">{t.market.live}: </span>
                      </>
                    )}
                    {fmtPrice(price)}
                  </p>
                  <p className={`text-sm font-semibold tabular-nums ${up ? "text-emerald-400" : "text-rose-400"}`}>
                    <span className="sr-only">{up ? t.market.directionUp : t.market.directionDown} </span>
                    {c.change_24h_pct == null ? "—" : `${up ? "↗" : "↘"} ${Math.abs(c.change_24h_pct).toFixed(2)}%`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        </>
      )}
      {meta && (
        <p
          className={`mt-3 text-xs leading-relaxed ${!wsFresh && (meta.stale || lastTickAt > 0) ? "text-amber-400" : "text-slate-400"}`}
          role={!wsFresh && (meta.stale || lastTickAt > 0) ? "status" : undefined}
        >
          {(() => {
            // Fase 5a, tarea 1: cada precio lleva su fecha/hora en hora de
            // Los Ángeles y su fuente real; un precio en caché añade su
            // antigüedad ("hace N min"), nunca se presenta como actual.
            const updatedLA = formatDateTimeTz(meta.updated, locale);
            const sourceName = displaySourceName(meta.source);
            const ageMin = ageInMinutes(meta.updated, now);
            const age =
              ageMin === null
                ? ""
                : ageMin < 1
                  ? t.market.ageNow
                  : ageMin < 60
                    ? t.market.ageMinutes.replace("{n}", String(ageMin))
                    : t.market.ageHours.replace("{n}", String(Math.floor(ageMin / 60)));
            if (wsFresh) {
              return t.market.liveNote.replace(
                "{time}",
                formatDateTimeTz(new Date(lastTickAt).toISOString(), locale),
              );
            }
            if (meta.stale || lastTickAt > 0) {
              return t.market.staleNote
                .replace("{source}", sourceName)
                .replace("{time}", updatedLA)
                .replace("{age}", age);
            }
            return t.market.publicNote.replace("{source}", sourceName).replace("{time}", updatedLA);
          })()}
        </p>
      )}
      <button
        type="button"
        onClick={() => load(true)}
        disabled={loading}
        className="mt-3 min-h-[44px] w-full rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? t.market.refreshing : t.market.refresh}
      </button>
    </Panel>
  );
}
