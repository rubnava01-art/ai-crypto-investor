"use client";

// Herramienta pública /herramientas/mapa-calor-publicitario
// (2026-12-19, pedido de Rubén): mapa de calor de atención para
// creativos publicitarios. Cinco modos: Cámara (eye-tracking real
// con la cámara frontal, modo principal), Imagen, Video, Web y
// Comparar A/B. Los modos algorítmicos usan lib/mapaCalor.ts y se
// etiquetan con honestidad (mcHonestAlgo); el modo cámara declara
// su precisión de zonas (mcHonestCamera). Todo corre en el
// navegador: ningún archivo se sube a un servidor.

import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../lib/i18n";
import { analyzeImage, type RgbaImage, type ZoneInput } from "../lib/mapaCalor";
import { AvisoError } from "./herramientasUi";
import { CameraMode } from "./mapaCalor/CameraMode";
import { ImageAnalysisView } from "./mapaCalor/ImageAnalysisView";
import {
  btnChip,
  btnPrimary,
  btnSecondary,
  fill,
  imageToRgba,
  loadImageFile,
  loadImgElement,
  panelClass,
  type LoadedImage,
  type ZoneState,
} from "./mapaCalor/helpers";

type Mode = "camera" | "image" | "video" | "web" | "ab";

interface VideoFrame {
  t: number;
  url: string;
  img: HTMLImageElement;
  rgba: RgbaImage;
  total: number;
  focusPct: number;
}

function Dropzone({
  h,
  label,
  accept,
  onFile,
}: {
  h: Record<string, string>;
  label: string;
  accept: string;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
        over ? "border-amber-400 bg-amber-500/5" : "border-slate-700 bg-slate-900/40"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <p className="text-sm text-slate-300">{h.mcDropHint}</p>
      <button type="button" onClick={() => inputRef.current?.click()} className={`${btnPrimary} mt-3`}>
        {label}
      </button>
    </div>
  );
}

async function extractVideoFrames(file: File): Promise<VideoFrame[]> {
  if (!file.type.startsWith("video/")) throw new Error("not-video");
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("video-load"));
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const count = Math.max(1, Math.min(30, Math.floor(duration) || 1));
    const frames: VideoFrame[] = [];
    for (let i = 0; i < count; i++) {
      const t = Math.min(i, Math.max(0, duration - 0.05));
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 2500);
        video.onseeked = () => {
          window.clearTimeout(timer);
          resolve();
        };
        video.currentTime = t;
      });
      const rgba = imageToRgba(video, video.videoWidth, video.videoHeight);
      const canvas = document.createElement("canvas");
      canvas.width = rgba.width;
      canvas.height = rgba.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(video, 0, 0, rgba.width, rgba.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      const img = await loadImgElement(dataUrl);
      const a = analyzeImage(rgba);
      frames.push({ t: i, url: dataUrl, img, rgba, total: a.score.pct, focusPct: a.focusPct });
    }
    if (frames.length === 0) throw new Error("no-frames");
    return frames;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function MapaCalorPanel() {
  const { t, lang } = useLanguage();
  const h = t.herramientas;
  const [mode, setMode] = useState<Mode>("camera");
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [zones, setZones] = useState<ZoneState[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [foldMode, setFoldMode] = useState<"desktop" | "mobile">("desktop");
  const [frames, setFrames] = useState<VideoFrame[]>([]);
  const [selectedFrame, setSelectedFrame] = useState(0);
  const [imageA, setImageA] = useState<LoadedImage | null>(null);
  const [imageB, setImageB] = useState<LoadedImage | null>(null);
  const imageUrlRef = useRef<string | null>(null);

  const zoneInputs: ZoneInput[] = useMemo(
    () => zones.map((z) => ({ kind: z.kind, rect: z.rect })),
    [zones],
  );

  const analysis = useMemo(
    () => (image ? analyzeImage(image.rgba, zoneInputs) : null),
    [image, zoneInputs],
  );

  const frameAnalysis = useMemo(() => {
    const f = frames[selectedFrame];
    return f ? analyzeImage(f.rgba, zoneInputs) : null;
  }, [frames, selectedFrame, zoneInputs]);

  const analysisA = useMemo(() => (imageA ? analyzeImage(imageA.rgba) : null), [imageA]);
  const analysisB = useMemo(() => (imageB ? analyzeImage(imageB.rgba) : null), [imageB]);

  // Libera las URL de objeto al desmontar.
  useEffect(() => {
    return () => {
      if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
    };
  }, []);

  const onImageFile = async (file: File) => {
    setError(null);
    setProcessing(true);
    try {
      const loaded = await loadImageFile(file);
      if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = loaded.url;
      setImage(loaded);
    } catch {
      setError(h.mcErrorFile ?? "");
    } finally {
      setProcessing(false);
    }
  };

  const onVideoFile = async (file: File) => {
    setError(null);
    setProcessing(true);
    try {
      const extracted = await extractVideoFrames(file);
      setFrames(extracted);
      setSelectedFrame(0);
    } catch {
      setError(h.mcErrorVideo ?? "");
    } finally {
      setProcessing(false);
    }
  };

  const onAbFile = async (which: "a" | "b", file: File) => {
    setError(null);
    setProcessing(true);
    try {
      const loaded = await loadImageFile(file);
      if (which === "a") setImageA(loaded);
      else setImageB(loaded);
    } catch {
      setError(h.mcErrorFile ?? "");
    } finally {
      setProcessing(false);
    }
  };

  const tabs: { id: Mode; label: string }[] = [
    { id: "camera", label: h.mcModeCamera ?? "" },
    { id: "image", label: h.mcModeImage ?? "" },
    { id: "video", label: h.mcModeVideo ?? "" },
    { id: "web", label: h.mcModeWeb ?? "" },
    { id: "ab", label: h.mcModeAB ?? "" },
  ];

  const strongest = frames.length
    ? frames.reduce((best, f, i) => (f.total > frames[best].total ? i : best), 0)
    : -1;
  const weakest = frames.length
    ? frames.reduce((best, f, i) => (f.total < frames[best].total ? i : best), 0)
    : -1;

  const abRows: { label: string; a: number | null; b: number | null }[] =
    analysisA && analysisB
      ? [
          { label: h.mcScoreTotal ?? "", a: analysisA.score.pct, b: analysisB.score.pct },
          { label: h.mcSubFocus ?? "", a: analysisA.score.focus, b: analysisB.score.focus },
          { label: h.mcSubClarity ?? "", a: analysisA.score.clarity, b: analysisB.score.clarity },
          { label: h.mcSubContrast ?? "", a: analysisA.score.contrast, b: analysisB.score.contrast },
          { label: h.mcSubThirds ?? "", a: analysisA.score.thirds, b: analysisB.score.thirds },
          { label: h.mcSubProducto ?? "", a: analysisA.score.producto, b: analysisB.score.producto },
          { label: h.mcSubCta ?? "", a: analysisA.score.cta, b: analysisB.score.cta },
          { label: h.mcSubOrden ?? "", a: analysisA.score.orden, b: analysisB.score.orden },
          { label: h.mcSubPrecio ?? "", a: analysisA.score.precio, b: analysisB.score.precio },
          { label: h.mcSubLogo ?? "", a: analysisA.score.logo, b: analysisB.score.logo },
          {
            label: h.mcSubText ?? "",
            a: analysisA.score.textLegibility,
            b: analysisB.score.textLegibility,
          },
        ]
      : [];

  const foldPct = foldMode === "desktop" ? 0.4 : 0.3;
  const foldLine = `${h.mcAboveFold ?? ""} (${foldMode === "desktop" ? h.mcWebDesktop ?? "" : h.mcWebMobile ?? ""}): ${Math.round(foldPct * 100)}%`;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={h.mapaCalorTitle ?? ""}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            onClick={() => setMode(tab.id)}
            className={
              mode === tab.id
                ? "inline-flex min-h-11 items-center justify-center rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                : btnChip
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        {mode === "camera" ? h.mcHonestCamera : h.mcHonestAlgo}
      </p>

      {processing ? (
        <p role="status" className="mt-3 text-sm text-slate-300">
          {h.mcProcessing}
        </p>
      ) : null}
      {error ? <AvisoError texto={error} /> : null}

      <div className="mt-4">
        {mode === "camera" ? (
          <CameraMode
            h={h}
            lang={lang}
            image={image}
            analysis={analysis}
            zones={zones}
            onImageFile={onImageFile}
            goToImageMode={() => setMode("image")}
          />
        ) : null}

        {mode === "image" ? (
          <div className="space-y-4">
            <Dropzone h={h} label={h.mcChooseImage ?? ""} accept="image/*" onFile={onImageFile} />
            {image && analysis ? (
              <ImageAnalysisView
                h={h}
                image={image}
                analysis={analysis}
                zones={zones}
                onZonesChange={setZones}
              />
            ) : null}
          </div>
        ) : null}

        {mode === "web" ? (
          <div className="space-y-4">
            <Dropzone h={h} label={h.mcChooseWeb ?? ""} accept="image/*" onFile={onImageFile} />
            <div className="flex flex-wrap gap-2" role="group" aria-label={h.mcAboveFold ?? ""}>
              <button
                type="button"
                aria-pressed={foldMode === "desktop"}
                onClick={() => setFoldMode("desktop")}
                className={
                  foldMode === "desktop"
                    ? "inline-flex min-h-11 items-center justify-center rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    : btnChip
                }
              >
                {h.mcWebDesktop}
              </button>
              <button
                type="button"
                aria-pressed={foldMode === "mobile"}
                onClick={() => setFoldMode("mobile")}
                className={
                  foldMode === "mobile"
                    ? "inline-flex min-h-11 items-center justify-center rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    : btnChip
                }
              >
                {h.mcWebMobile}
              </button>
            </div>
            {image && analysis ? (
              <ImageAnalysisView
                h={h}
                image={image}
                analysis={analysis}
                zones={zones}
                onZonesChange={setZones}
                foldPct={foldPct}
                reportExtra={[foldLine]}
              />
            ) : null}
          </div>
        ) : null}

        {mode === "video" ? (
          <div className="space-y-4">
            <Dropzone h={h} label={h.mcChooseVideo ?? ""} accept="video/*" onFile={onVideoFile} />
            {frames.length > 0 ? (
              <section className={panelClass} aria-label={h.mcVideoTimeline ?? ""}>
                <h3 className="text-sm font-semibold text-slate-100">{h.mcVideoTimeline}</h3>
                <div className="mt-3 flex items-end gap-1 overflow-x-auto pb-1">
                  {frames.map((f, i) => (
                    <button
                      key={f.t}
                      type="button"
                      onClick={() => setSelectedFrame(i)}
                      aria-pressed={selectedFrame === i}
                      aria-label={fill(h.mcVideoFrame, { s: f.t })}
                      className="flex min-h-11 shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                    >
                      <span
                        aria-hidden="true"
                        className={`block w-5 rounded-t ${selectedFrame === i ? "bg-amber-400" : "bg-slate-600"}`}
                        style={{ height: `${8 + f.total * 0.6}px` }}
                      />
                      <span className="text-[11px] tabular-nums text-slate-400">
                        {fill(h.mcVideoFrame, { s: f.t })}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  {h.mcVideoStrongest}: {fill(h.mcVideoFrame, { s: frames[strongest]?.t ?? 0 })} (
                  {frames[strongest]?.total}/100)
                </p>
                <p className="text-sm text-slate-300">
                  {h.mcVideoWeakest}: {fill(h.mcVideoFrame, { s: frames[weakest]?.t ?? 0 })} (
                  {frames[weakest]?.total}/100)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {frames.map((f, i) => (
                    <button
                      key={`thumb-${f.t}`}
                      type="button"
                      onClick={() => setSelectedFrame(i)}
                      aria-pressed={selectedFrame === i}
                      aria-label={fill(h.mcVideoFrame, { s: f.t })}
                      className={`min-h-11 overflow-hidden rounded-lg border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 ${
                        selectedFrame === i ? "border-amber-400" : "border-slate-800"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt="" className="h-14 w-auto object-contain" />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            {frames[selectedFrame] && frameAnalysis ? (
              <ImageAnalysisView
                h={h}
                image={{
                  url: frames[selectedFrame].url,
                  name: fill(h.mcVideoFrame, { s: frames[selectedFrame].t }),
                  rgba: frames[selectedFrame].rgba,
                  img: frames[selectedFrame].img,
                }}
                analysis={frameAnalysis}
                zones={zones}
                onZonesChange={setZones}
              />
            ) : null}
          </div>
        ) : null}

        {mode === "ab" ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  { which: "a" as const, label: h.mcChooseA ?? "", img: imageA, a: analysisA },
                  { which: "b" as const, label: h.mcChooseB ?? "", img: imageB, a: analysisB },
                ]
              ).map((side) => (
                <div key={side.which} className="space-y-3">
                  <Dropzone
                    h={h}
                    label={side.label}
                    accept="image/*"
                    onFile={(f) => onAbFile(side.which, f)}
                  />
                  {side.img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={side.img.url}
                      alt={side.img.name}
                      className="max-h-64 w-full rounded-lg border border-slate-800 object-contain"
                    />
                  ) : null}
                  {side.a ? (
                    <p className="text-center text-3xl font-bold tabular-nums text-amber-400">
                      {side.a.score.pct}
                      <span className="text-sm font-semibold text-slate-400">/100</span>
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
            {analysisA && analysisB ? (
              <section className={panelClass} aria-label={h.mcModeAB ?? ""}>
                <p role="status" className="text-base font-semibold text-emerald-300">
                  {analysisA.score.pct === analysisB.score.pct
                    ? h.mcAbTie
                    : fill(h.mcAbWinner, {
                        which:
                          analysisA.score.pct > analysisB.score.pct
                            ? (h.mcAbA ?? "A")
                            : (h.mcAbB ?? "B"),
                      })}
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400">
                        <th className="py-1.5 pr-3 font-medium">{h.mcScoreTitle}</th>
                        <th className="py-1.5 pr-3 font-medium">{h.mcAbA}</th>
                        <th className="py-1.5 font-medium">{h.mcAbB}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abRows.map((row) => (
                        <tr key={row.label} className="border-b border-slate-800/60 tabular-nums">
                          <td className="py-1.5 pr-3 text-slate-300">{row.label}</td>
                          <td
                            className={`py-1.5 pr-3 ${row.a !== null && row.b !== null && row.a > row.b ? "font-bold text-amber-300" : "text-slate-200"}`}
                          >
                            {row.a === null ? "—" : row.a}
                          </td>
                          <td
                            className={`py-1.5 ${row.a !== null && row.b !== null && row.b > row.a ? "font-bold text-amber-300" : "text-slate-200"}`}
                          >
                            {row.b === null ? "—" : row.b}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setMode("image")} className={btnSecondary}>
                    {h.mcModeImage}
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
