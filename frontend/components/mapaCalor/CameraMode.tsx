"use client";

// Modo Cámara del Mapa de calor publicitario (eye-tracking real con
// la cámara frontal): consentimiento explícito estilo BIPA antes de
// encender la cámara (18+, sin plantillas faciales), MediaPipe Face
// Landmarker cargado solo al activar, calibración guiada de 9 puntos
// + validación independiente de 5 puntos (umbral ≤8 %), sesiones de
// mirada sobre un creativo a pantalla completa, comparación
// predicción vs mirada real, hit ratio por zona con puerta del CTA
// y sesiones guardadas en localStorage SOLO como celdas agregadas
// por zona (ningún fotograma ni trayectoria cruda se guarda).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CALIBRATION_POINTS,
  CTA_HIT_GATE_PCT,
  VALIDATION_MAX_ERROR_PCT,
  VALIDATION_POINTS,
  applyCalibration,
  calibrationErrorPct,
  combinedDwellByZone,
  combinedHeatmap,
  computeFixations,
  dwellByZone,
  extractIrisFeatures,
  fitCalibration,
  gazeHeatmap,
  hitRatioByZone,
  migrateSession,
  sessionFromFixations,
  timeToFirstFixationMs,
  validationQuality,
  type CalibrationModel,
  type CalibrationSample,
  type GazeFixation,
  type GazeSample,
  type GazeSession,
  type ValidationQuality,
  type ZoneDwell,
} from "../../lib/eyeTracking";
import type { HeatmapAnalysis, ZoneInput } from "../../lib/mapaCalor";
import { AvisoError } from "../herramientasUi";
import {
  btnChip,
  btnPrimary,
  btnSecondary,
  fill,
  kindLabel,
  metricText,
  paintFixations,
  paintHeat,
  panelClass,
  uid,
  type Dict,
  type LoadedImage,
  type ZoneState,
} from "./helpers";

const SESSIONS_KEY = "gbp-mapa-calor-sesiones-v2";
const SESSIONS_KEY_V1 = "gbp-mapa-calor-sesiones-v1";
const MAX_SESSIONS = 20;

interface FaceLandmarkerLike {
  detectForVideo: (
    video: HTMLVideoElement,
    timestamp: number,
  ) => { faceLandmarks?: { x: number; y: number; z?: number }[][] };
  close?: () => void;
}

interface VisionModule {
  FilesetResolver: { forVisionTasks: (path: string) => Promise<unknown> };
  FaceLandmarker: {
    createFromOptions: (fileset: unknown, options: unknown) => Promise<FaceLandmarkerLike>;
  };
}

type CamPhase = "idle" | "loading" | "ready" | "denied" | "unsupported";

interface SessionResult {
  samples: GazeSample[];
  fixations: GazeFixation[];
  durationMs: number;
}

function DwellRows({ h, rows }: { h: Dict; rows: ZoneDwell[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {rows.map((d, i) => (
        <li
          key={`${d.kind}-${i}`}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-800 bg-fintech-header px-3 py-2 text-sm text-slate-200"
        >
          <span className="font-semibold text-slate-100">{kindLabel(h, d.kind)}</span>
          <span className="tabular-nums">
            {metricText(h.mcDwellPct, `${d.dwellPct.toFixed(1)}%`, {
              pct: d.dwellPct.toFixed(1),
            })}
          </span>
          <span className="tabular-nums text-slate-400">
            {d.ttffMs === null
              ? h.mcDwellNever
              : metricText(h.mcDwellTtff, `${(d.ttffMs / 1000).toFixed(1)}s`, {
                  s: (d.ttffMs / 1000).toFixed(1),
                })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function CameraMode({
  h,
  lang,
  image,
  analysis,
  zones,
  onImageFile,
  goToImageMode,
}: {
  h: Dict;
  lang: string;
  image: LoadedImage | null;
  analysis: HeatmapAnalysis | null;
  zones: ZoneState[];
  onImageFile: (file: File) => void;
  goToImageMode: () => void;
}) {
  const [phase, setPhase] = useState<CamPhase>("idle");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [calib, setCalib] = useState<{
    model: CalibrationModel;
    errorPct: number;
    validationErrorPct: number | null;
    quality: ValidationQuality | null;
  } | null>(null);
  const [calibFailed, setCalibFailed] = useState(false);
  const [calibPoint, setCalibPoint] = useState<number | null>(null);
  const [flowKind, setFlowKind] = useState<"calib" | "valid">("calib");
  const [sessionSeconds, setSessionSeconds] = useState(5);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [sessions, setSessions] = useState<GazeSession[]>([]);
  const [saved, setSaved] = useState(false);
  const [showCombined, setShowCombined] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarkerLike | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDetectRef = useRef(0);
  const featuresRef = useRef<number[] | null>(null);
  const faceRef = useRef(false);
  const calibSamplesRef = useRef<CalibrationSample[]>([]);
  const validationSamplesRef = useRef<CalibrationSample[]>([]);
  const pendingModelRef = useRef<{ model: CalibrationModel; errorPct: number } | null>(null);
  const flowKindRef = useRef<"calib" | "valid">("calib");
  const calibCollectRef = useRef<{ target: { x: number; y: number } } | null>(null);
  const calibTimersRef = useRef<number[]>([]);
  const calibIndexRef = useRef(0);
  const sessionRef = useRef<{ start: number; samples: GazeSample[] } | null>(null);
  const sessionTimerRef = useRef<number | null>(null);
  const creativeRef = useRef<HTMLImageElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const predCanvasRef = useRef<HTMLCanvasElement>(null);
  const realCanvasRef = useRef<HTMLCanvasElement>(null);
  const pathCanvasRef = useRef<HTMLCanvasElement>(null);
  const combinedCanvasRef = useRef<HTMLCanvasElement>(null);
  const calibRef = useRef<{
    model: CalibrationModel;
    errorPct: number;
    validationErrorPct: number | null;
    quality: ValidationQuality | null;
  } | null>(null);

  useEffect(() => {
    calibRef.current = calib;
  }, [calib]);

  const zoneInputs: ZoneInput[] = useMemo(
    () => zones.map((z) => ({ kind: z.kind, rect: z.rect })),
    [zones],
  );

  // Sesiones guardadas (celdas agregadas v2; las v1 con trayectorias
  // crudas se migran a celdas al cargar y la clave vieja se borra).
  useEffect(() => {
    try {
      const rawV2 = window.localStorage.getItem(SESSIONS_KEY);
      const rawV1 = window.localStorage.getItem(SESSIONS_KEY_V1);
      const parsed: unknown = rawV2 ? JSON.parse(rawV2) : rawV1 ? JSON.parse(rawV1) : null;
      if (!Array.isArray(parsed)) return;
      const migrated = parsed
        .map((s) => migrateSession(s))
        .filter((s): s is GazeSession => s !== null)
        .slice(-MAX_SESSIONS);
      setSessions(migrated);
      if (rawV1) {
        window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(migrated));
        window.localStorage.removeItem(SESSIONS_KEY_V1);
      }
    } catch {
      // localStorage no disponible: la lista queda vacía.
    }
  }, []);

  const stopTracks = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    featuresRef.current = null;
    faceRef.current = false;
    setFaceDetected(false);
  }, []);

  // Limpieza total al desmontar: cámara, bucle y temporizadores.
  useEffect(() => {
    return () => {
      stopTracks();
      calibTimersRef.current.forEach((t) => window.clearTimeout(t));
      if (sessionTimerRef.current !== null) window.clearTimeout(sessionTimerRef.current);
      landmarkerRef.current?.close?.();
      landmarkerRef.current = null;
    };
  }, [stopTracks]);

  const recordSample = useCallback(() => {
    const features = featuresRef.current;
    const session = sessionRef.current;
    const creative = creativeRef.current;
    const calibration = calibRef.current;
    if (!features || !session || !creative || !calibration) return;
    const screen = applyCalibration(calibration.model, features);
    const rect = creative.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = screen.x * window.innerWidth;
    const py = screen.y * window.innerHeight;
    const x = (px - rect.left) / rect.width;
    const y = (py - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    session.samples.push({ x, y, t: performance.now() - session.start });
  }, []);

  const startLoop = useCallback(() => {
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const now = performance.now();
      if (document.hidden || now - lastDetectRef.current < 50) return;
      lastDetectRef.current = now;
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;
      if (!video || !landmarker || video.readyState < 2) return;
      try {
        const res = landmarker.detectForVideo(video, now);
        const landmarks = res.faceLandmarks?.[0];
        const features = landmarks ? extractIrisFeatures(landmarks) : null;
        featuresRef.current = features;
        const hasFace = features !== null;
        if (hasFace !== faceRef.current) {
          faceRef.current = hasFace;
          setFaceDetected(hasFace);
        }
        if (features && calibCollectRef.current) {
          const sample: CalibrationSample = {
            features: [...features],
            target: calibCollectRef.current.target,
          };
          if (flowKindRef.current === "valid") validationSamplesRef.current.push(sample);
          else calibSamplesRef.current.push(sample);
        }
        if (sessionRef.current) recordSample();
      } catch {
        // Un fotograma fallido no detiene el bucle.
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [recordSample]);

  const activate = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase("unsupported");
      return;
    }
    setPhase("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      if (!landmarkerRef.current) {
        // MediaPipe se carga por CDN solo al activar la cámara (nunca
        // en el home). El consentimiento declara la descarga y que el
        // runtime puede enviar métricas de uso sin imágenes. El
        // auto-hospedaje quedó como lote propio: el conector de push
        // limita el snapshot total a ~2.7 MB y los activos pesan
        // ~18 MB en base64 (ver nota de publicación).
        const visionUrl: string =
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
        const vision = (await import(/* webpackIgnore: true */ visionUrl)) as VisionModule;
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
        );
        landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          },
          runningMode: "VIDEO",
          numFaces: 1,
        });
      }
      setPhase("ready");
      startLoop();
    } catch (e) {
      stopTracks();
      const name = e instanceof Error ? e.name : "";
      setPhase(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unsupported");
    }
  };

  const stopCamera = () => {
    stopTracks();
    setPhase("idle");
    setCalibPoint(null);
    calibCollectRef.current = null;
    pendingModelRef.current = null;
    flowKindRef.current = "calib";
    setFlowKind("calib");
    calibTimersRef.current.forEach((t) => window.clearTimeout(t));
    calibTimersRef.current = [];
  };

  // ------------------------------------------- calibración+validación --
  const finishValidation = useCallback(() => {
    calibCollectRef.current = null;
    setCalibPoint(null);
    const pending = pendingModelRef.current;
    if (!pending) return;
    const samples = validationSamplesRef.current;
    const validationErrorPct =
      samples.length >= 5 ? calibrationErrorPct(pending.model, samples) : null;
    setCalib({
      model: pending.model,
      errorPct: pending.errorPct,
      validationErrorPct,
      quality: validationErrorPct === null ? null : validationQuality(validationErrorPct),
    });
    pendingModelRef.current = null;
  }, []);

  const runPoint = useCallback(
    (index: number) => {
      calibIndexRef.current = index;
      setCalibPoint(index);
      const points = flowKindRef.current === "valid" ? VALIDATION_POINTS : CALIBRATION_POINTS;
      const target = points[index];
      const advance = () => {
        calibCollectRef.current = null;
        if (index + 1 < points.length) runPoint(index + 1);
        else if (flowKindRef.current === "valid") finishValidation();
        else finishCalibration();
      };
      const settle = window.setTimeout(() => {
        calibCollectRef.current = { target };
        const collect = window.setTimeout(advance, 900);
        calibTimersRef.current.push(collect);
      }, 400);
      calibTimersRef.current.push(settle);
    },
    [finishValidation],
  );

  const finishCalibration = useCallback(() => {
    calibCollectRef.current = null;
    const samples = calibSamplesRef.current;
    const model = fitCalibration(samples);
    if (!model) {
      setCalibPoint(null);
      setCalibFailed(true);
      return;
    }
    setCalibFailed(false);
    // Calibración ajustada: sigue la validación independiente de 5
    // puntos antes de habilitar sesiones.
    pendingModelRef.current = { model, errorPct: calibrationErrorPct(model, samples) };
    validationSamplesRef.current = [];
    flowKindRef.current = "valid";
    setFlowKind("valid");
    runPoint(0);
  }, [runPoint]);

  const startCalibration = () => {
    calibSamplesRef.current = [];
    validationSamplesRef.current = [];
    pendingModelRef.current = null;
    flowKindRef.current = "calib";
    setFlowKind("calib");
    setCalibFailed(false);
    runPoint(0);
  };

  /** Toque en el punto: recoge 600 ms desde ya y avanza. */
  const tapCalibPoint = () => {
    const index = calibIndexRef.current;
    const points = flowKindRef.current === "valid" ? VALIDATION_POINTS : CALIBRATION_POINTS;
    calibTimersRef.current.forEach((t) => window.clearTimeout(t));
    calibTimersRef.current = [];
    calibCollectRef.current = { target: points[index] };
    const t = window.setTimeout(() => {
      calibCollectRef.current = null;
      if (index + 1 < points.length) runPoint(index + 1);
      else if (flowKindRef.current === "valid") finishValidation();
      else finishCalibration();
    }, 600);
    calibTimersRef.current.push(t);
  };

  // ---------------------------------------------------------- sesión --
  const startSession = () => {
    if (!calib || !image || phase !== "ready") return;
    const seconds = Math.min(30, Math.max(3, Math.round(sessionSeconds) || 5));
    sessionRef.current = { start: performance.now(), samples: [] };
    setResult(null);
    setSaved(false);
    setSessionRunning(true);
    sessionTimerRef.current = window.setTimeout(() => {
      const session = sessionRef.current;
      sessionRef.current = null;
      setSessionRunning(false);
      if (!session) return;
      setResult({
        samples: session.samples,
        fixations: computeFixations(session.samples),
        durationMs: seconds * 1000,
      });
    }, seconds * 1000);
  };

  // Pintado de resultados (predicción vs mirada real + ruta). El mapa
  // real se difumina según el error de validación medido.
  useEffect(() => {
    if (!result || !image || !analysis) return;
    const { width: w, height: hgt } = image.rgba;
    const err = calib?.validationErrorPct ?? calib?.errorPct ?? 0;
    if (predCanvasRef.current)
      paintHeat(predCanvasRef.current, image.img, analysis.saliency, w, hgt, 0.65);
    if (realCanvasRef.current)
      paintHeat(
        realCanvasRef.current,
        image.img,
        gazeHeatmap(result.fixations, w, hgt, err),
        w,
        hgt,
        0.65,
      );
    if (pathCanvasRef.current)
      paintFixations(pathCanvasRef.current, image.img, result.fixations, w, hgt);
  }, [result, image, analysis, calib]);

  useEffect(() => {
    if (!showCombined || !image || sessions.length === 0) return;
    const { width: w, height: hgt } = image.rgba;
    if (combinedCanvasRef.current)
      paintHeat(combinedCanvasRef.current, image.img, combinedHeatmap(sessions, w, hgt), w, hgt, 0.65);
  }, [showCombined, sessions, image]);

  const saveSession = () => {
    if (!result) return;
    // Solo celdas agregadas por zona: las muestras crudas mueren con
    // el resultado en memoria, nunca llegan a localStorage.
    const session = sessionFromFixations({
      id: uid(),
      createdAt: Date.now(),
      stimulusLabel: image?.name ?? "imagen",
      durationMs: result.durationMs,
      fixations: result.fixations,
      validationErrorPct: calib?.validationErrorPct ?? null,
    });
    const next = [...sessions, session].slice(-MAX_SESSIONS);
    setSessions(next);
    try {
      window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
    } catch {
      // Sin almacenamiento: la sesión queda solo en memoria.
    }
    setSaved(true);
  };

  const clearSessions = () => {
    setSessions([]);
    setShowCombined(false);
    try {
      window.localStorage.removeItem(SESSIONS_KEY);
      window.localStorage.removeItem(SESSIONS_KEY_V1);
    } catch {
      // Nada que borrar.
    }
  };

  const ttffMs = result ? timeToFirstFixationMs(result.fixations) : null;
  const dwell = result ? dwellByZone(result.fixations, zoneInputs) : [];
  const combinedDwell = combinedDwellByZone(sessions, zoneInputs);
  const hitRows = hitRatioByZone(sessions, zoneInputs);
  const ctaHit = hitRows.find((r) => r.kind === "cta");
  const ctaHitGate =
    ctaHit !== undefined && sessions.length > 0 && ctaHit.hitRatioPct < CTA_HIT_GATE_PCT;
  const locale = lang === "en" ? "en-US" : "es-ES";

  return (
    <div className="space-y-4">
      <details className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60">
          {h.mcPrivacyTitle}
        </summary>
        <p role="note" className="pb-1 text-sm leading-relaxed text-amber-200">
          {h.mcPrivacy}
        </p>
      </details>

      <section className={panelClass} aria-label={h.mcModeCamera ?? ""}>
        <div className="flex flex-wrap items-start gap-4">
          <div className="w-40 shrink-0">
            <div className="relative">
              <video
                ref={videoRef}
                playsInline
                muted
                aria-label={h.mcModeCamera ?? ""}
                className="aspect-[4/3] w-full -scale-x-100 rounded-lg border border-slate-800 bg-fintech-header object-cover"
              />
              {phase !== "ready" && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-fintech-header px-3 text-center"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span className="text-xs font-medium leading-snug text-slate-400">{h.mcCamPlaceholder}</span>
                </div>
              )}
            </div>
            <p role="status" className="mt-1 text-xs text-slate-400">
              {phase === "ready"
                ? faceDetected
                  ? h.mcCamReady
                  : h.mcCamNoFace
                : phase === "loading"
                  ? h.mcCamLoading
                  : ""}
            </p>
          </div>
          <div className="min-w-56 flex-1">
            {phase === "idle" ? (
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{h.mcConsentTitle}</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                  {h.mcConsentBody}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {h.mcConsentModel}
                </p>
                <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-2 text-sm leading-relaxed text-slate-200">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(e) => setAgeConfirmed(e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 accent-amber-500"
                  />
                  <span>{h.mcConsentAge}</span>
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={activate}
                    disabled={!ageConfirmed}
                    className={btnPrimary}
                  >
                    {h.mcConsentAccept}
                  </button>
                  <button type="button" onClick={goToImageMode} className={btnSecondary}>
                    {h.mcConsentDecline}
                  </button>
                </div>
              </div>
            ) : null}
            {phase === "loading" ? (
              <p role="status" className="text-sm text-slate-300">
                {h.mcCamLoading}
              </p>
            ) : null}
            {phase === "ready" ? (
              <button type="button" onClick={stopCamera} className={btnSecondary}>
                {h.mcCamStop}
              </button>
            ) : null}
            {phase === "denied" ? (
              <div>
                <AvisoError texto={h.mcCamDenied ?? ""} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={activate} className={btnPrimary}>
                    {h.mcCamActivate}
                  </button>
                  <button type="button" onClick={goToImageMode} className={btnSecondary}>
                    {h.mcModeImage}
                  </button>
                </div>
              </div>
            ) : null}
            {phase === "unsupported" ? (
              <div>
                <AvisoError texto={h.mcCamUnsupported ?? ""} />
                <div className="mt-3">
                  <button type="button" onClick={goToImageMode} className={btnSecondary}>
                    {h.mcModeImage}
                  </button>
                </div>
              </div>
            ) : null}

            {phase === "ready" ? (
              <div className="mt-4">
                {calib ? (
                  <div>
                    <p role="status" className="text-sm text-emerald-300">
                      {fill(h.mcCalibDone, { pct: calib.errorPct.toFixed(1) })}
                    </p>
                    {calib.validationErrorPct !== null ? (
                      <p
                        role="status"
                        className={`mt-1 text-sm ${calib.quality === "buena" ? "text-emerald-300" : "text-amber-300"}`}
                      >
                        {fill(h.mcValidDone, {
                          pct: calib.validationErrorPct.toFixed(1),
                          umbral: VALIDATION_MAX_ERROR_PCT,
                        })}{" "}
                        {calib.quality === "buena" ? h.mcValidGood : h.mcValidLow}
                      </p>
                    ) : (
                      <p role="status" className="mt-1 text-sm text-amber-300">
                        {h.mcValidLow}
                      </p>
                    )}
                    <button type="button" onClick={startCalibration} className={`${btnChip} mt-2`}>
                      {h.mcCalibRecalibrate}
                    </button>
                  </div>
                ) : (
                  <div>
                    <button type="button" onClick={startCalibration} className={btnPrimary}>
                      {h.mcCalibrate}
                    </button>
                    <p className="mt-2 text-sm text-slate-400">{h.mcCalibNeeded}</p>
                    {calibFailed ? <AvisoError texto={h.mcCamNoFace ?? ""} /> : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className={panelClass} aria-label={h.mcSessionStart ?? ""}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label={h.mcChooseImage ?? ""}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImageFile(f);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondary}>
            {h.mcChooseImage}
          </button>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={image.name}
              className="h-14 w-auto max-w-40 rounded-lg border border-slate-800 object-contain"
            />
          ) : null}
          <div>
            <label htmlFor="mc-session-seconds" className="text-xs text-slate-400">
              {h.mcSessionSeconds}
            </label>
            <input
              id="mc-session-seconds"
              type="number"
              min={3}
              max={30}
              value={sessionSeconds}
              onChange={(e) => setSessionSeconds(Number(e.target.value))}
              className="mt-1 block min-h-11 w-24 rounded-lg border border-slate-700 bg-fintech-header px-3 py-2 text-sm tabular-nums text-slate-100 focus:border-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
            />
          </div>
          <button
            type="button"
            onClick={startSession}
            disabled={!calib || !image || phase !== "ready" || sessionRunning}
            className={btnPrimary}
          >
            {h.mcSessionStart}
          </button>
        </div>
        {!calib ? <p className="mt-2 text-sm text-slate-400">{h.mcCalibNeeded}</p> : null}
      </section>

      {result ? (
        <section className={panelClass} aria-label={h.mcSessionDone ?? ""}>
          <h3 className="text-base font-semibold text-slate-100">{h.mcSessionDone}</h3>
          <p className="mt-2 text-sm tabular-nums text-slate-200">
            {metricText(h.mcFixationsCount, String(result.fixations.length), {
              n: result.fixations.length,
            })}
          </p>
          <p className="text-sm tabular-nums text-slate-200">
            {ttffMs === null
              ? h.mcDwellNever
              : metricText(h.mcTtff, `${(ttffMs / 1000).toFixed(1)}s`, {
                  s: (ttffMs / 1000).toFixed(1),
                })}
          </p>
          {calib?.quality === "baja" && calib.validationErrorPct !== null ? (
            <p role="status" className="mt-1 text-sm text-amber-300">
              {fill(h.mcQualityLow, { pct: calib.validationErrorPct.toFixed(1) })}
            </p>
          ) : null}

          <h4 className="mt-4 text-sm font-semibold text-slate-100">{h.mcCompareTitle}</h4>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <figure>
              <canvas
                ref={predCanvasRef}
                role="img"
                aria-label={h.mcPredLabel ?? ""}
                className="block h-auto w-full max-w-full rounded-lg border border-slate-800"
              />
              <figcaption className="mt-1 text-xs text-slate-400">{h.mcPredLabel}</figcaption>
            </figure>
            <figure>
              <canvas
                ref={realCanvasRef}
                role="img"
                aria-label={h.mcRealLabel ?? ""}
                className="block h-auto w-full max-w-full rounded-lg border border-slate-800"
              />
              <figcaption className="mt-1 text-xs text-slate-400">{h.mcRealLabel}</figcaption>
            </figure>
          </div>
          <figure className="mt-3">
            <canvas
              ref={pathCanvasRef}
              role="img"
              aria-label={h.mcGazePath ?? ""}
              className="mx-auto block h-auto w-full max-w-2xl rounded-lg border border-slate-800"
            />
            <figcaption className="mt-1 text-center text-xs text-slate-400">{h.mcGazePath}</figcaption>
          </figure>

          <h4 className="mt-4 text-sm font-semibold text-slate-100">{h.mcDwellTitle}</h4>
          {zoneInputs.length === 0 ? (
            <div className="mt-2">
              <p className="text-sm text-slate-400">{h.mcNoZones}</p>
              <button type="button" onClick={goToImageMode} className={`${btnChip} mt-2`}>
                {h.mcModeImage}
              </button>
            </div>
          ) : (
            <DwellRows h={h} rows={dwell} />
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={saveSession} disabled={saved} className={btnPrimary}>
              {saved ? h.mcSessionsSaved : h.mcSessionsSave}
            </button>
          </div>
        </section>
      ) : null}

      <section className={panelClass} aria-label={h.mcSessionsTitle ?? ""}>
        <h3 className="text-base font-semibold text-slate-100">{h.mcSessionsTitle}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{h.mcSessionsNote}</p>
        {sessions.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">{h.mcSessionsEmpty}</p>
        ) : (
          <>
            <ul className="mt-2 space-y-1.5">
              {sessions.map((s, i) => (
                <li key={s.id} className="text-sm tabular-nums text-slate-300">
                  {fill(h.mcSessionName, { n: i + 1 })} ·{" "}
                  {new Date(s.createdAt).toLocaleString(locale)} · {s.stimulusLabel}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowCombined((v) => !v)}
                aria-pressed={showCombined}
                className={btnSecondary}
              >
                {h.mcSessionsCombined}
              </button>
              <button type="button" onClick={clearSessions} className={btnChip}>
                {h.mcSessionsClear}
              </button>
            </div>
            {showCombined ? (
              <div className="mt-3">
                {image ? (
                  <canvas
                    ref={combinedCanvasRef}
                    role="img"
                    aria-label={h.mcSessionsCombined ?? ""}
                    className="mx-auto block h-auto w-full max-w-2xl rounded-lg border border-slate-800"
                  />
                ) : null}
                {zoneInputs.length > 0 ? <DwellRows h={h} rows={combinedDwell} /> : null}
                {zoneInputs.length > 0 ? (
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-slate-100">{h.mcHitTitle}</h4>
                    <ul className="mt-2 space-y-2">
                      {hitRows.map((r, i) => (
                        <li
                          key={`${r.kind}-${i}`}
                          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-800 bg-fintech-header px-3 py-2 text-sm text-slate-200"
                        >
                          <span className="font-semibold text-slate-100">
                            {kindLabel(h, r.kind)}
                          </span>
                          <span className="tabular-nums">
                            {fill(h.mcHitRow, {
                              hits: r.sessionsWithHit,
                              total: r.totalSessions,
                              pct: Math.round(r.hitRatioPct),
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {ctaHitGate && ctaHit ? (
                      <p
                        role="alert"
                        className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm leading-relaxed text-rose-200"
                      >
                        {fill(h.mcHitGate, { pct: Math.round(ctaHit.hitRatioPct) })}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </section>

      {calibPoint !== null ? (
        <div
          className="fixed inset-0 z-50 bg-black"
          role="dialog"
          aria-label={(flowKind === "valid" ? h.mcValidTitle : h.mcCalibTitle) ?? ""}
        >
          <div className="pointer-events-none absolute inset-x-0 top-6 px-4 text-center">
            <p className="text-base font-semibold text-slate-100">
              {flowKind === "valid" ? h.mcValidTitle : h.mcCalibTitle}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {flowKind === "valid" ? h.mcValidHint : h.mcCalibHint}
            </p>
            <p className="mt-1 text-sm tabular-nums text-amber-300">
              {fill(flowKind === "valid" ? h.mcValidPoint : h.mcCalibPoint, {
                n: calibPoint + 1,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={tapCalibPoint}
            aria-label={fill(flowKind === "valid" ? h.mcValidPoint : h.mcCalibPoint, {
              n: calibPoint + 1,
            })}
            className="absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-amber-400 bg-amber-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            style={{
              left: `${(flowKind === "valid" ? VALIDATION_POINTS : CALIBRATION_POINTS)[calibPoint].x * 100}%`,
              top: `${(flowKind === "valid" ? VALIDATION_POINTS : CALIBRATION_POINTS)[calibPoint].y * 100}%`,
            }}
          >
            <span aria-hidden="true" className="mx-auto block h-2.5 w-2.5 rounded-full bg-amber-300" />
          </button>
        </div>
      ) : null}

      {sessionRunning && image ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" role="dialog" aria-label={h.mcSessionStart ?? ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={creativeRef}
            src={image.url}
            alt={image.name}
            className="max-h-[96dvh] max-w-[98vw] object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
