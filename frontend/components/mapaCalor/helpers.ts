// Utilidades compartidas de la UI del Mapa de calor publicitario
// (2026-12-19): carga local de imágenes reducidas a ≤320 px, pintado
// de mapas de calor y fijaciones en canvas, sustitución de
// placeholders i18n {nombre} y construcción del informe en texto.
// Todo corre en el navegador; ningún archivo se sube a un servidor.

import {
  CTA_GATE_MIN_PCT,
  saliencyToRgba,
  type HeatmapAnalysis,
  type RgbaImage,
  type ZoneKind,
  type ZoneRect,
} from "../../lib/mapaCalor";

export type Dict = Record<string, string>;

/** Zona editable en la UI (ZoneInput + id estable para React). */
export interface ZoneState {
  id: string;
  kind: ZoneKind;
  rect: ZoneRect;
}

/** Imagen cargada localmente: URL de objeto, píxeles reducidos para
 * el motor y el elemento <img> para pintar en canvas. */
export interface LoadedImage {
  url: string;
  name: string;
  rgba: RgbaImage;
  img: HTMLImageElement;
}

export const MAX_SIDE = 320;

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

let uidCounter = 0;
export function uid(): string {
  uidCounter += 1;
  return `mc-${Date.now().toString(36)}-${uidCounter}`;
}

/** Sustituye {nombre} en un texto i18n con los parámetros dados. */
export function fill(
  text: string | undefined,
  params: Record<string, string | number> = {},
): string {
  if (!text) return "";
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m,
  );
}

/** Texto de métrica: si la plantilla trae placeholder lo sustituye;
 * si no, añade ": valor". Así la UI funciona con cualquier redacción. */
export function metricText(
  text: string | undefined,
  value: string,
  params: Record<string, string | number> = {},
): string {
  const t = text ?? "";
  if (/\{\w+\}/.test(t)) return fill(t, { pct: value, n: value, s: value, ...params });
  return t ? `${t}: ${value}` : value;
}

export function kindLabel(h: Dict, kind: ZoneKind): string {
  switch (kind) {
    case "producto":
      return h.mcZoneProducto ?? kind;
    case "cta":
      return h.mcZoneCta ?? kind;
    case "logo":
      return h.mcZoneLogo ?? kind;
    case "texto":
      return h.mcZoneTexto ?? kind;
    case "precio":
      return h.mcZonePrecio ?? kind;
  }
}

/** Orden de presentación = orden de lectura ideal. */
export const ZONE_KINDS: ZoneKind[] = ["texto", "producto", "precio", "cta", "logo"];

export const zoneColor: Record<ZoneKind, string> = {
  producto: "#34d399",
  cta: "#f59e0b",
  logo: "#38bdf8",
  texto: "#e879f9",
  precio: "#fb923c",
};

/** Etiqueta del veredicto del Índice de claridad visual. */
export function clarityVerdictLabel(h: Dict, verdict: "claro" | "friccion" | "revisar"): string {
  if (verdict === "claro") return h.mcVerdictClaro ?? verdict;
  if (verdict === "friccion") return h.mcVerdictFriccion ?? verdict;
  return h.mcVerdictRevisar ?? verdict;
}

/** Reduce un <img> ya cargado a píxeles RGBA de lado mayor ≤320. */
export function imageToRgba(img: HTMLImageElement | HTMLVideoElement, srcW: number, srcH: number): RgbaImage {
  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const hgt = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = hgt;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas-2d");
  ctx.drawImage(img, 0, 0, w, hgt);
  const data = ctx.getImageData(0, 0, w, hgt);
  return { data: data.data, width: w, height: hgt };
}

export function loadImgElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("img-load"));
    img.src = url;
  });
}

/** Carga un archivo de imagen del usuario (solo memoria local). */
export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!file.type.startsWith("image/")) throw new Error("not-image");
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImgElement(url);
    const rgba = imageToRgba(img, img.naturalWidth, img.naturalHeight);
    return { url, name: file.name, rgba, img };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** Pinta imagen + mapa de calor (saliencia o mirada) con opacidad. */
export function paintHeat(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  map: Float32Array,
  w: number,
  hgt: number,
  opacity: number,
): void {
  canvas.width = w;
  canvas.height = hgt;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.globalAlpha = 1;
  ctx.drawImage(img, 0, 0, w, hgt);
  const heat = document.createElement("canvas");
  heat.width = w;
  heat.height = hgt;
  const hctx = heat.getContext("2d");
  if (!hctx) return;
  const imageData = hctx.createImageData(w, hgt);
  imageData.data.set(saliencyToRgba(map, w, hgt));
  hctx.putImageData(imageData, 0, 0);
  ctx.globalAlpha = clamp(opacity, 0, 1);
  ctx.drawImage(heat, 0, 0);
  ctx.globalAlpha = 1;
}

/** Pinta imagen + fijaciones numeradas unidas por una ruta. */
export function paintFixations(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  points: { x: number; y: number }[],
  w: number,
  hgt: number,
): void {
  canvas.width = w;
  canvas.height = hgt;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(img, 0, 0, w, hgt);
  if (points.length === 0) return;
  const r = Math.max(9, Math.min(w, hgt) * 0.045);
  ctx.strokeStyle = "rgba(245,158,11,0.85)";
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = p.x * w;
    const y = p.y * hgt;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  points.forEach((p, i) => {
    const x = p.x * w;
    const y = p.y * hgt;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(3,7,18,0.82)";
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    ctx.stroke();
    ctx.fillStyle = "#fde68a";
    ctx.font = `bold ${Math.round(r * 1.05)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x, y + 0.5);
  });
}

/** Pinta solo la imagen (vista original). */
export function paintOriginal(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  w: number,
  hgt: number,
): void {
  canvas.width = w;
  canvas.height = hgt;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(img, 0, 0, w, hgt);
}

export function verdictLabel(h: Dict, verdict: "alto" | "medio" | "bajo"): string {
  if (verdict === "alto") return h.mcZoneVerdictAlto ?? verdict;
  if (verdict === "medio") return h.mcZoneVerdictMedio ?? verdict;
  return h.mcZoneVerdictBajo ?? verdict;
}

export function recText(h: Dict, key: string, params: Record<string, number>): string {
  return fill(h[`mcRec${key}`], params);
}

const signed = (v: number) => `${v >= 0 ? "+" : ""}${Math.round(v * 100)}`;

/** Informe en texto plano listo para copiar (mcCopyReport). */
export function buildReport(
  h: Dict,
  a: HeatmapAnalysis,
  extraLines: string[] = [],
): string {
  const s = a.score;
  const lines: string[] = [
    h.mcReportTitle ?? "",
    `${h.mcScoreTotal ?? ""}: ${s.total}/${s.maxPoints} (${s.pct}%) — ${clarityVerdictLabel(h, s.verdict)}`,
    h.mcScoreSubtitle ?? "",
    `${h.mcSubFocus ?? ""}: ${s.focus}/100`,
    `${h.mcSubClarity ?? ""}: ${s.clarity}/100`,
    `${h.mcSubContrast ?? ""}: ${s.contrast}/100`,
    `${h.mcSubThirds ?? ""}: ${s.thirds}/100`,
  ];
  if (s.gateCta && s.ctaAttentionPct !== null) {
    lines.push(
      fill(h.mcGateCta, { pct: Math.round(s.ctaAttentionPct), umbral: CTA_GATE_MIN_PCT }),
    );
  }
  if (s.producto !== null) lines.push(`${h.mcSubProducto ?? ""}: ${s.producto}/100`);
  if (s.cta !== null) lines.push(`${h.mcSubCta ?? ""}: ${s.cta}/100`);
  if (s.orden !== null) lines.push(`${h.mcSubOrden ?? ""}: ${s.orden}/100`);
  if (s.precio !== null) lines.push(`${h.mcSubPrecio ?? ""}: ${s.precio}/100`);
  if (s.logo !== null) lines.push(`${h.mcSubLogo ?? ""}: ${s.logo}/100`);
  if (s.textLegibility !== null) lines.push(`${h.mcSubText ?? ""}: ${s.textLegibility}/100`);
  lines.push(h.mcScoreNoComprehension ?? "");
  lines.push(
    metricText(h.mcMetricFocus, `${a.focusPct.toFixed(1)}%`, { pct: a.focusPct.toFixed(1) }),
    metricText(h.mcMetricConcentration, `${Math.round(a.concentration * 100)}%`),
    metricText(h.mcMetricContrast, `${Math.round(a.meanContrast * 100)}%`),
    metricText(h.mcMetricBrightness, `${Math.round(a.meanLuminance * 100)}%`),
    metricText(h.mcMetricSaturation, `${Math.round(a.meanSaturation * 100)}%`),
    metricText(h.mcMetricBalanceLR, signed(a.balanceLR)),
    metricText(h.mcMetricBalanceTB, signed(a.balanceTB)),
  );
  for (const z of a.zones) {
    lines.push(
      `${kindLabel(h, z.kind)}: ${metricText(h.mcZoneAttention, `${z.attentionPct.toFixed(1)}%`, { pct: z.attentionPct.toFixed(1) })} (${verdictLabel(h, z.verdict)})`,
    );
  }
  lines.push(...extraLines);
  lines.push(h.mcRecsTitle ?? "");
  for (const r of a.recommendations) lines.push(`- ${recText(h, r.key, r.params)}`);
  lines.push(h.mcHonestAlgo ?? "");
  return lines.filter((l) => l.trim() !== "").join("\n");
}

// Clases compartidas (tema oscuro de la plataforma, acento ámbar).
export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40";
export const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 disabled:cursor-not-allowed disabled:opacity-40";
export const btnChip =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 disabled:cursor-not-allowed disabled:opacity-40";
export const panelClass = "rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5";
