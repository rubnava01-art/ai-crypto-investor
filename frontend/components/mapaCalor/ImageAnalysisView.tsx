"use client";

// Vista de análisis de imagen del Mapa de calor publicitario:
// vistas original / calor / fijaciones, zonas arrastrables
// (Producto, CTA, Logo, Texto), puntuación, métricas, rejilla 3×3,
// recomendaciones, descarga PNG e informe copiable. La reutilizan
// los modos Imagen, Web y el fotograma elegido en Video.

import { useEffect, useRef, useState } from "react";
import {
  CLARITY_WEIGHTS,
  CTA_GATE_MIN_PCT,
  type HeatmapAnalysis,
  type ZoneKind,
} from "../../lib/mapaCalor";
import {
  ZONE_KINDS,
  btnChip,
  btnPrimary,
  btnSecondary,
  buildReport,
  clarityVerdictLabel,
  clamp,
  fill,
  kindLabel,
  metricText,
  paintFixations,
  paintHeat,
  paintOriginal,
  panelClass,
  recText,
  uid,
  verdictLabel,
  zoneColor,
  type Dict,
  type LoadedImage,
  type ZoneState,
} from "./helpers";

type View = "original" | "heat" | "fix";

interface DragState {
  id: string;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  orig: { x: number; y: number; w: number; h: number };
}

const signed = (v: number) => `${v >= 0 ? "+" : ""}${Math.round(v * 100)}`;

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-slate-300">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-slate-100">{value}/100</span>
      </div>
      <div
        className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-800"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-amber-500"
          style={{ width: `${clamp(value, 0, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function ImageAnalysisView({
  h,
  image,
  analysis,
  zones,
  onZonesChange,
  foldPct = null,
  reportExtra = [],
}: {
  h: Dict;
  image: LoadedImage;
  analysis: HeatmapAnalysis;
  zones: ZoneState[];
  onZonesChange: (zones: ZoneState[]) => void;
  /** Línea "above the fold" (0..1) para el modo Web; null = sin línea. */
  foldPct?: number | null;
  reportExtra?: string[];
}) {
  const [view, setView] = useState<View>("heat");
  const [opacity, setOpacity] = useState(0.65);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const { width: w, height: hgt } = image.rgba;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (view === "heat") paintHeat(canvas, image.img, analysis.saliency, w, hgt, opacity);
    else if (view === "fix") paintFixations(canvas, image.img, analysis.fixations, w, hgt);
    else paintOriginal(canvas, image.img, w, hgt);
  }, [view, opacity, analysis, image, w, hgt]);

  const addZone = (kind: ZoneKind) => {
    const n = zones.length;
    const rect = {
      x: clamp(0.3 + (n % 4) * 0.06, 0, 0.7),
      y: clamp(0.3 + (n % 3) * 0.08, 0, 0.75),
      w: 0.3,
      h: 0.22,
    };
    onZonesChange([...zones, { id: uid(), kind, rect }]);
  };

  const removeZone = (id: string) => onZonesChange(zones.filter((z) => z.id !== id));

  const onZonePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    zone: ZoneState,
    mode: "move" | "resize",
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: zone.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...zone.rect },
    };
  };

  const onZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const wrap = wrapRef.current;
    if (!drag || !wrap) return;
    const box = wrap.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    const dx = (e.clientX - drag.startX) / box.width;
    const dy = (e.clientY - drag.startY) / box.height;
    onZonesChange(
      zones.map((z) => {
        if (z.id !== drag.id) return z;
        if (drag.mode === "move") {
          return {
            ...z,
            rect: {
              ...drag.orig,
              x: clamp(drag.orig.x + dx, 0, 1 - drag.orig.w),
              y: clamp(drag.orig.y + dy, 0, 1 - drag.orig.h),
            },
          };
        }
        return {
          ...z,
          rect: {
            ...drag.orig,
            w: clamp(drag.orig.w + dx, 0.04, 1 - drag.orig.x),
            h: clamp(drag.orig.h + dy, 0.04, 1 - drag.orig.y),
          },
        };
      }),
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const downloadPng = () => {
    const scale = 2;
    const canvas = document.createElement("canvas");
    paintHeat(canvas, image.img, analysis.saliency, w, hgt, opacity);
    const out = document.createElement("canvas");
    out.width = w * scale;
    out.height = hgt * scale;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mapa-calor.png";
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildReport(h, analysis, reportExtra));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const s = analysis.score;
  const subScores: { label: string; value: number; weight: number }[] = [
    { label: h.mcSubFocus ?? "", value: s.focus, weight: CLARITY_WEIGHTS.focus },
    { label: h.mcSubClarity ?? "", value: s.clarity, weight: CLARITY_WEIGHTS.clarity },
    { label: h.mcSubContrast ?? "", value: s.contrast, weight: CLARITY_WEIGHTS.contrast },
    { label: h.mcSubThirds ?? "", value: s.thirds, weight: CLARITY_WEIGHTS.thirds },
  ];
  if (s.producto !== null)
    subScores.push({ label: h.mcSubProducto ?? "", value: s.producto, weight: CLARITY_WEIGHTS.producto });
  if (s.cta !== null)
    subScores.push({ label: h.mcSubCta ?? "", value: s.cta, weight: CLARITY_WEIGHTS.cta });
  if (s.orden !== null)
    subScores.push({ label: h.mcSubOrden ?? "", value: s.orden, weight: CLARITY_WEIGHTS.orden });
  if (s.precio !== null)
    subScores.push({ label: h.mcSubPrecio ?? "", value: s.precio, weight: CLARITY_WEIGHTS.precio });
  if (s.logo !== null)
    subScores.push({ label: h.mcSubLogo ?? "", value: s.logo, weight: CLARITY_WEIGHTS.logo });
  if (s.textLegibility !== null)
    subScores.push({ label: h.mcSubText ?? "", value: s.textLegibility, weight: CLARITY_WEIGHTS.textLegibility });

  const verdictColor =
    s.verdict === "claro"
      ? "text-emerald-300"
      : s.verdict === "friccion"
        ? "text-amber-300"
        : "text-rose-300";

  const metrics: string[] = [
    metricText(h.mcMetricFocus, `${analysis.focusPct.toFixed(1)}%`, {
      pct: analysis.focusPct.toFixed(1),
    }),
    metricText(h.mcMetricConcentration, `${Math.round(analysis.concentration * 100)}%`),
    metricText(h.mcMetricContrast, `${Math.round(analysis.meanContrast * 100)}%`),
    metricText(h.mcMetricBrightness, `${Math.round(analysis.meanLuminance * 100)}%`),
    metricText(h.mcMetricSaturation, `${Math.round(analysis.meanSaturation * 100)}%`),
    metricText(h.mcMetricBalanceLR, signed(analysis.balanceLR)),
    metricText(h.mcMetricBalanceTB, signed(analysis.balanceTB)),
  ];

  const viewBtn = (v: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === v}
      onClick={() => setView(v)}
      className={
        view === v
          ? "inline-flex min-h-11 items-center justify-center rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          : btnChip
      }
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className={panelClass}>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={h.mcViewHeat ?? ""}>
          {viewBtn("original", h.mcViewOriginal ?? "")}
          {viewBtn("heat", h.mcViewHeat ?? "")}
          {viewBtn("fix", h.mcViewFix ?? "")}
          {view === "heat" ? (
            <div className="flex min-w-44 flex-1 items-center gap-2 sm:max-w-64">
              <label htmlFor="mc-opacity" className="text-xs text-slate-400">
                {h.mcOpacity}
              </label>
              <input
                id="mc-opacity"
                type="range"
                min={0}
                max={100}
                value={Math.round(opacity * 100)}
                onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                className="min-h-11 flex-1 accent-amber-500"
              />
            </div>
          ) : null}
        </div>

        <div ref={wrapRef} className="relative mx-auto mt-3 w-full max-w-2xl">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={h.mcViewHeat ?? h.mapaCalorTitle ?? ""}
            className="block h-auto w-full max-w-full rounded-lg border border-slate-800"
          />
          {foldPct !== null ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-rose-400"
              style={{ top: `${foldPct * 100}%` }}
            >
              <span className="absolute right-1 top-1 rounded bg-rose-500/90 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {h.mcAboveFold}
              </span>
            </div>
          ) : null}
          {zones.map((z) => (
            <div
              key={z.id}
              role="button"
              tabIndex={0}
              aria-label={`${kindLabel(h, z.kind)} — ${h.mcZoneHint ?? ""}`}
              className="absolute cursor-move touch-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{
                left: `${z.rect.x * 100}%`,
                top: `${z.rect.y * 100}%`,
                width: `${z.rect.w * 100}%`,
                height: `${z.rect.h * 100}%`,
                border: `2px solid ${zoneColor[z.kind]}`,
                backgroundColor: `${zoneColor[z.kind]}22`,
              }}
              onPointerDown={(e) => onZonePointerDown(e, z, "move")}
              onPointerMove={onZonePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 rounded-br px-1 py-0.5 text-[11px] font-semibold text-slate-950"
                style={{ backgroundColor: zoneColor[z.kind] }}
              >
                {kindLabel(h, z.kind)}
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-5 w-5 cursor-se-resize touch-none rounded-tl"
                style={{ backgroundColor: zoneColor[z.kind] }}
                onPointerDown={(e) =>
                  onZonePointerDown(e as unknown as React.PointerEvent<HTMLDivElement>, z, "resize")
                }
                onPointerMove={onZonePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              />
            </div>
          ))}
        </div>

        <div className="mt-4">
          <h3 className="text-sm font-semibold text-slate-100">{h.mcZonesTitle}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{h.mcZoneHint}</p>
          <p className="mt-2 text-xs font-medium text-slate-400">{h.mcZoneAdd}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {ZONE_KINDS.map((kind) => (
              <button key={kind} type="button" onClick={() => addZone(kind)} className={btnChip}>
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{ backgroundColor: zoneColor[kind] }}
                />
                {kindLabel(h, kind)}
              </button>
            ))}
          </div>
          {zones.length === 0 ? (
            <p className="mt-2 text-sm text-slate-400">{h.mcNoZones}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {zones.map((z, i) => {
                const zr = analysis.zones[i];
                return (
                  <li
                    key={z.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-800 bg-[#0B0F19] px-3 py-2"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-3 rounded-sm"
                      style={{ backgroundColor: zoneColor[z.kind] }}
                    />
                    <span className="text-sm font-semibold text-slate-100">
                      {kindLabel(h, z.kind)}
                    </span>
                    {zr ? (
                      <span className="text-sm text-slate-300">
                        {metricText(h.mcZoneAttention, `${zr.attentionPct.toFixed(1)}%`, {
                          pct: zr.attentionPct.toFixed(1),
                        })}{" "}
                        · {verdictLabel(h, zr.verdict)}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeZone(z.id)}
                      aria-label={`${h.mcZoneRemove ?? ""}: ${kindLabel(h, z.kind)}`}
                      className="ml-auto inline-flex min-h-11 items-center rounded-lg border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                    >
                      {h.mcZoneRemove}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panelClass} aria-label={h.mcScoreTitle ?? ""}>
          <h3 className="text-sm font-semibold text-slate-100">{h.mcScoreTitle}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{h.mcScoreSubtitle}</p>
          <p className="mt-2 text-5xl font-bold tabular-nums text-amber-400">
            {s.total}
            <span className="text-lg font-semibold text-slate-400">/{s.maxPoints}</span>
            <span className="ml-2 text-2xl font-semibold tabular-nums text-slate-300">
              {s.pct}%
            </span>
          </p>
          <p className="text-xs tabular-nums text-slate-400">
            {fill(h.mcScorePoints, { total: s.total, max: s.maxPoints })}
          </p>
          <p role="status" className={`mt-2 text-base font-semibold ${verdictColor}`}>
            {clarityVerdictLabel(h, s.verdict)}
          </p>
          {s.gateCta && s.ctaAttentionPct !== null ? (
            <p
              role="alert"
              className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm leading-relaxed text-rose-200"
            >
              {fill(h.mcGateCta, {
                pct: Math.round(s.ctaAttentionPct),
                umbral: CTA_GATE_MIN_PCT,
              })}
            </p>
          ) : null}
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {h.mcScoreNoComprehension}
          </p>
          <div className="mt-4 space-y-3">
            {subScores.map((sub) => (
              <ScoreBar
                key={sub.label}
                label={`${sub.label} · ${sub.weight} pts`}
                value={sub.value}
              />
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">{h.mcWeightsNote}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={downloadPng} className={btnPrimary}>
              {h.mcDownloadPng}
            </button>
            <button type="button" onClick={copyReport} className={btnSecondary}>
              {copied ? h.mcCopied : h.mcCopyReport}
            </button>
          </div>
        </section>

        <section className={panelClass} aria-label={h.mcMetricsTitle ?? ""}>
          <h3 className="text-sm font-semibold text-slate-100">{h.mcMetricsTitle}</h3>
          <ul className="mt-2 space-y-1.5">
            {metrics.map((m) => (
              <li key={m} className="text-sm tabular-nums text-slate-200">
                {m}
              </li>
            ))}
          </ul>
          <h3 className="mt-4 text-sm font-semibold text-slate-100">{h.mcGridTitle}</h3>
          <div className="mt-2 grid max-w-60 grid-cols-3 gap-1" role="img" aria-label={h.mcGridTitle ?? ""}>
            {analysis.grid3x3.map((pct, i) => (
              <div
                key={i}
                className="flex aspect-square items-center justify-center rounded text-xs font-semibold tabular-nums text-slate-100"
                style={{
                  backgroundColor: `rgba(245,158,11,${clamp(pct / 40, 0.06, 1).toFixed(2)})`,
                }}
              >
                {pct.toFixed(0)}%
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={panelClass} aria-label={h.mcRecsTitle ?? ""}>
        <h3 className="text-sm font-semibold text-slate-100">{h.mcRecsTitle}</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-200">
          {analysis.recommendations.map((r) => (
            <li key={r.key}>{recText(h, r.key, r.params)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
