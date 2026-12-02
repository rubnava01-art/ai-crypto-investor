"use client";

import { useLanguage } from "../lib/i18n";

/** Badge DEMO/simulación (F8, decisión de Rubén 2026-11-02): NUNCA se
 * quita. La variante prominente (ámbar) vive en la cabecera y en cada
 * vista de trading hay al menos una etiqueta visible; la variante
 * `quiet` (gris, más pequeña, mismo texto DEMO) es para los badges por
 * panel, contra la fatiga de 7+ señales en una pantalla. */
export function DemoBadge({ quiet = false }: { quiet?: boolean } = {}) {
  return (
    <span
      className={
        // M13: mínimo de texto funcional 12 px (antes 10/11 px) y zinc-400
        // como mínimo para el texto secundario. La etiqueta DEMO no se
        // toca en texto ni presencia, solo en tamaño/contraste.
        quiet
          ? "inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-md bg-zinc-500/10 px-2 py-1 text-xs font-semibold leading-none tracking-widest text-zinc-400 ring-1 ring-inset ring-zinc-500/30"
          : "inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-bold leading-none tracking-widest text-amber-400 ring-1 ring-inset ring-amber-500/40"
      }
    >
      DEMO
    </span>
  );
}

/** Punto de estado: antes solo color (aria-hidden). Fase 5 (F2): palabra
 * de estado oculta visualmente, pasada por el llamador porque el mismo
 * punto significa cosas distintas según el panel (conectado, en marcha…). */
export function StatusDot({
  on,
  red = false,
  srText,
}: {
  on: boolean;
  red?: boolean;
  srText?: string;
}) {
  const { t } = useLanguage();
  const color = red && on ? "bg-red-500" : on ? "bg-emerald-500" : "bg-zinc-600";
  const text = srText ?? (on ? t.reliability.statusConnected : t.reliability.statusDisconnected);
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-inset ring-white/10 ${color}`} aria-hidden />
      <span className="sr-only">{text}</span>
    </span>
  );
}

/** Estado vacío con acción opcional (2026-11-17): recuadro punteado +
 * frase + un botón que hace algo (crear el primer elemento, enfocar el
 * campo de creación…). Sin acción sigue siendo solo texto centrado. */
/** Estado vacío (2026-12-02, F22): variante `compact` para listas
 * (comentarios, posts) — mismo aspecto, menos aire que el py-8 de los
 * paneles del dashboard. `.fintech-empty` queda como alias visual del
 * mismo patrón; los paneles nuevos usan este componente. */
export function EmptyState({
  text,
  actionLabel,
  onAction,
  compact = false,
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <div className={`rounded-xl border border-dashed border-zinc-700 px-4 text-center ${compact ? "py-4" : "py-8"}`}>
      <p className="text-sm leading-relaxed text-zinc-400">{text}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
