// Eye-tracking con cámara (2026-12-19, ampliación de Rubén): lógica
// PURA del modo de mirada real del Mapa de calor publicitario.
// La cámara y MediaPipe viven en la UI tras una interfaz fina; aquí
// solo hay matemáticas testeables: rasgos del iris desde landmarks,
// calibración por regresión cuadrática, fijaciones I-DT desde
// muestras de mirada, dwell por zona y mapa de calor combinado.
//
// HONESTIDAD: webcam/cámara frontal + calibración de 9 puntos da
// precisión aproximada de ZONAS (qué tercio mira la persona), no
// medición clínica ni de laboratorio. La UI lo declara así. Ningún
// fotograma se guarda ni se sube.
//
// v1.1 (2026-12-19): validación independiente de 5 puntos tras la
// calibración (umbral ≤8 % del ancho; si falla, la sesión se marca
// de calidad baja y el mapa se difumina según el error medido), y
// las sesiones guardadas ya NO conservan trayectorias crudas: se
// agregan en celdas de rejilla (dwell por celda) en el navegador,
// sin video ni plantillas faciales.

import type { ZoneInput, ZoneKind } from "./mapaCalor";

/** Muestra de mirada en coordenadas normalizadas del estímulo (0..1). */
export interface GazeSample {
  x: number;
  y: number;
  /** ms desde el inicio de la sesión. */
  t: number;
}

/** Fijación calculada desde muestras (I-DT). */
export interface GazeFixation {
  x: number;
  y: number;
  startMs: number;
  durationMs: number;
}

/** Landmark facial mínimo (formato MediaPipe: x/y normalizados). */
export interface FaceLandmark {
  x: number;
  y: number;
  z?: number;
}

// Índices MediaPipe Face Mesh / Face Landmarker (con iris, 478 puntos).
const LEFT_EYE = { outer: 33, inner: 133, top: 159, bottom: 145, iris: 468 };
const RIGHT_EYE = { outer: 263, inner: 362, top: 386, bottom: 374, iris: 473 };
const NOSE_TIP = 1;

/**
 * Rasgos de mirada desde landmarks: [u, v, yaw, pitch] donde u/v es
 * la posición relativa del iris dentro del ojo (promedio de ambos
 * ojos, 0..1) y yaw/pitch es un proxy de pose de cabeza (punta de la
 * nariz respecto al punto medio entre ojos, normalizado por la
 * distancia entre ojos). Devuelve null si faltan landmarks.
 */
export function extractIrisFeatures(landmarks: FaceLandmark[]): number[] | null {
  if (!landmarks || landmarks.length <= RIGHT_EYE.iris) return null;
  const eyeRatio = (eye: typeof LEFT_EYE) => {
    const outer = landmarks[eye.outer];
    const inner = landmarks[eye.inner];
    const top = landmarks[eye.top];
    const bottom = landmarks[eye.bottom];
    const iris = landmarks[eye.iris];
    if (!outer || !inner || !top || !bottom || !iris) return null;
    // u en términos de imagen (0 = esquina izquierda del ojo en la
    // foto): min/max evita depender del orden outer/inner, que se
    // invierte entre ojos.
    const xMin = Math.min(outer.x, inner.x);
    const w = Math.abs(inner.x - outer.x);
    const hgt = bottom.y - top.y;
    if (w < 1e-6 || Math.abs(hgt) < 1e-6) return null;
    return { u: (iris.x - xMin) / w, v: (iris.y - top.y) / hgt };
  };
  const left = eyeRatio(LEFT_EYE);
  const right = eyeRatio(RIGHT_EYE);
  if (!left || !right) return null;
  const nose = landmarks[NOSE_TIP];
  const leftIris = landmarks[LEFT_EYE.iris];
  const rightIris = landmarks[RIGHT_EYE.iris];
  if (!nose || !leftIris || !rightIris) return null;
  const midX = (leftIris.x + rightIris.x) / 2;
  const midY = (leftIris.y + rightIris.y) / 2;
  const eyeDist = Math.max(1e-6, Math.abs(rightIris.x - leftIris.x));
  const yaw = (nose.x - midX) / eyeDist;
  const pitch = (nose.y - midY) / eyeDist;
  return [(left.u + right.u) / 2, (left.v + right.v) / 2, yaw, pitch];
}

// ---------------------------------------------------------- calibración --

export interface CalibrationSample {
  features: number[];
  target: { x: number; y: number };
}

export interface CalibrationModel {
  /** Coeficientes por salida [x, y] sobre la base cuadrática. */
  coefX: number[];
  coefY: number[];
  featureCount: number;
}

/** Base cuadrática [1, u, v, u², uv, v², yaw, pitch] (yaw/pitch solo
 * si el vector de rasgos los trae). */
function basis(features: number[]): number[] {
  const [u = 0.5, v = 0.5, yaw = 0, pitch = 0] = features;
  return [1, u, v, u * u, u * v, v * v, yaw, pitch];
}

/** Resuelve A·x = b por eliminación gaussiana con pivoteo parcial. */
function solveLinear(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) return null;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/**
 * Ajusta la regresión de calibración (mínimos cuadrados sobre la base
 * cuadrática, con regularización mínima para estabilidad). Necesita
 * al menos 9 muestras (la calibración guiada usa 9 puntos × varias
 * muestras por punto).
 */
export function fitCalibration(samples: CalibrationSample[]): CalibrationModel | null {
  if (samples.length < 9) return null;
  const dim = basis(samples[0].features).length;
  const ata: number[][] = Array.from({ length: dim }, () => new Array(dim).fill(0));
  const atx = new Array(dim).fill(0);
  const aty = new Array(dim).fill(0);
  for (const s of samples) {
    const phi = basis(s.features);
    for (let i = 0; i < dim; i++) {
      for (let j = 0; j < dim; j++) ata[i][j] += phi[i] * phi[j];
      atx[i] += phi[i] * s.target.x;
      aty[i] += phi[i] * s.target.y;
    }
  }
  // Regularización ridge mínima: estabiliza sin sesgar de forma visible.
  for (let i = 0; i < dim; i++) ata[i][i] += 1e-6;
  const coefX = solveLinear(ata, atx);
  const coefY = solveLinear(ata, aty);
  if (!coefX || !coefY) return null;
  return { coefX, coefY, featureCount: samples[0].features.length };
}

/** Aplica la calibración: rasgos del iris → punto de pantalla 0..1. */
export function applyCalibration(model: CalibrationModel, features: number[]): { x: number; y: number } {
  const phi = basis(features);
  const dot = (coef: number[]) => phi.reduce((s, v, i) => s + v * (coef[i] ?? 0), 0);
  return {
    x: Math.max(0, Math.min(1, dot(model.coefX))),
    y: Math.max(0, Math.min(1, dot(model.coefY))),
  };
}

/** Error medio de calibración en % de pantalla (distancia euclídea
 * media sobre las muestras de validación). */
export function calibrationErrorPct(model: CalibrationModel, samples: CalibrationSample[]): number {
  if (samples.length === 0) return 100;
  let sum = 0;
  for (const s of samples) {
    const p = applyCalibration(model, s.features);
    sum += Math.hypot(p.x - s.target.x, p.y - s.target.y);
  }
  return (sum / samples.length) * 100;
}

/** Los 9 puntos de calibración (rejilla 3×3 con margen). */
export const CALIBRATION_POINTS: { x: number; y: number }[] = [
  { x: 0.08, y: 0.08 },
  { x: 0.5, y: 0.08 },
  { x: 0.92, y: 0.08 },
  { x: 0.08, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.92, y: 0.5 },
  { x: 0.08, y: 0.92 },
  { x: 0.5, y: 0.92 },
  { x: 0.92, y: 0.92 },
];

/** Los 5 puntos de VALIDACIÓN independiente (distintos de los de
 * calibración): comprueban la precisión real tras calibrar. */
export const VALIDATION_POINTS: { x: number; y: number }[] = [
  { x: 0.25, y: 0.25 },
  { x: 0.75, y: 0.25 },
  { x: 0.5, y: 0.5 },
  { x: 0.25, y: 0.75 },
  { x: 0.75, y: 0.75 },
];

/** Umbral de validación: error medio ≤8 % de la pantalla = precisión
 * por zonas confirmada. Por encima, calidad baja (zonas gruesas). */
export const VALIDATION_MAX_ERROR_PCT = 8;

export type ValidationQuality = "buena" | "baja";

export function validationQuality(errorPct: number): ValidationQuality {
  return errorPct <= VALIDATION_MAX_ERROR_PCT ? "buena" : "baja";
}

// ----------------------------------------------------------- fijaciones --

export interface FixationOptions {
  /** Dispersión máxima (suma de rangos x+y, normalizada) para que la
   * ventana siga siendo una fijación. ~0.05 ≈ zona de ~2–3°. */
  dispersion?: number;
  /** Duración mínima de fijación en ms. */
  minDurationMs?: number;
}

/**
 * Fijaciones I-DT: ventana deslizante que crece mientras la
 * dispersión se mantiene bajo el umbral; si dura ≥ minDurationMs se
 * registra como fijación en su centroide.
 */
export function computeFixations(samples: GazeSample[], opts: FixationOptions = {}): GazeFixation[] {
  const dispersion = opts.dispersion ?? 0.05;
  const minDuration = opts.minDurationMs ?? 100;
  const sorted = [...samples].sort((a, b) => a.t - b.t);
  const fixations: GazeFixation[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    let minX = sorted[i].x;
    let maxX = sorted[i].x;
    let minY = sorted[i].y;
    let maxY = sorted[i].y;
    while (j + 1 < sorted.length) {
      const s = sorted[j + 1];
      const nMinX = Math.min(minX, s.x);
      const nMaxX = Math.max(maxX, s.x);
      const nMinY = Math.min(minY, s.y);
      const nMaxY = Math.max(maxY, s.y);
      if (nMaxX - nMinX + (nMaxY - nMinY) > dispersion) break;
      minX = nMinX;
      maxX = nMaxX;
      minY = nMinY;
      maxY = nMaxY;
      j++;
    }
    const duration = sorted[j].t - sorted[i].t;
    if (duration >= minDuration) {
      let sx = 0;
      let sy = 0;
      for (let k = i; k <= j; k++) {
        sx += sorted[k].x;
        sy += sorted[k].y;
      }
      const count = j - i + 1;
      fixations.push({
        x: sx / count,
        y: sy / count,
        startMs: sorted[i].t,
        durationMs: duration,
      });
      i = j + 1;
    } else {
      i++;
    }
  }
  return fixations;
}

/** Tiempo hasta la primera fijación (ms), total o dentro de una zona. */
export function timeToFirstFixationMs(
  fixations: GazeFixation[],
  zone?: ZoneInput,
): number | null {
  const inZone = (f: GazeFixation) =>
    !zone ||
    (f.x >= zone.rect.x &&
      f.x <= zone.rect.x + zone.rect.w &&
      f.y >= zone.rect.y &&
      f.y <= zone.rect.y + zone.rect.h);
  const first = fixations.find(inZone);
  return first ? first.startMs : null;
}

export interface ZoneDwell {
  kind: ZoneKind;
  /** % del tiempo total de fijación dentro de la zona. */
  dwellPct: number;
  dwellMs: number;
  fixationCount: number;
  /** ms hasta la primera fijación en la zona (null si nunca). */
  ttffMs: number | null;
}

/** Dwell por zona marcada (Producto/CTA/Logo/Texto). */
export function dwellByZone(fixations: GazeFixation[], zones: ZoneInput[]): ZoneDwell[] {
  const totalMs = fixations.reduce((s, f) => s + f.durationMs, 0);
  return zones.map((z) => {
    const inside = fixations.filter(
      (f) =>
        f.x >= z.rect.x &&
        f.x <= z.rect.x + z.rect.w &&
        f.y >= z.rect.y &&
        f.y <= z.rect.y + z.rect.h,
    );
    const dwellMs = inside.reduce((s, f) => s + f.durationMs, 0);
    return {
      kind: z.kind,
      dwellPct: totalMs <= 0 ? 0 : (dwellMs / totalMs) * 100,
      dwellMs,
      fixationCount: inside.length,
      ttffMs: inside.length ? inside[0].startMs : null,
    };
  });
}

/**
 * Mapa de calor de fijaciones: splat gaussiano ponderado por
 * duración, normalizado 0..1. Compatible con saliencyToRgba.
 * `errorPct` (error de validación medido) ensancha el difuminado:
 * a mayor error, mapa más grueso y honesto (sigma ×(1+error/12),
 * con el error topado a 20 %).
 */
export function gazeHeatmap(
  fixations: GazeFixation[],
  w: number,
  h: number,
  errorPct = 0,
): Float32Array {
  const map = new Float32Array(w * h);
  const sigma = Math.min(w, h) * 0.045 * (1 + Math.min(Math.max(errorPct, 0), 20) / 12);
  const radius = Math.ceil(sigma * 3);
  for (const f of fixations) {
    const cx = f.x * w;
    const cy = f.y * h;
    const weight = Math.max(1, f.durationMs) / 300;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(w - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(h - 1, Math.ceil(cy + radius));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        map[y * w + x] += weight * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
      }
    }
  }
  let max = 0;
  for (let i = 0; i < map.length; i++) if (map[i] > max) max = map[i];
  if (max > 0) for (let i = 0; i < map.length; i++) map[i] /= max;
  return map;
}

/** Celda agregada de una sesión guardada: dwell total y nº de
 * fijaciones cuyo centro cayó en la celda. Sin trayectorias crudas. */
export interface GazeCell {
  col: number;
  row: number;
  dwellMs: number;
  count: number;
}

/** Sesión de mirada guardada v2 (v1.1): solo celdas agregadas por
 * zona y metadatos — nunca video, nunca muestras crudas, nunca
 * plantillas faciales. Vive solo en el navegador del usuario. */
export interface GazeSession {
  id: string;
  createdAt: number;
  /** Etiqueta del estímulo (nombre de archivo o "imagen"/"video"). */
  stimulusLabel: string;
  durationMs: number;
  gridCols: number;
  gridRows: number;
  cells: GazeCell[];
  fixationCount: number;
  /** ms hasta la primera fijación (null si no hubo). */
  ttffMs: number | null;
  /** Error de validación de 5 puntos de la sesión (null si no se validó). */
  validationErrorPct: number | null;
}

/** Rejilla de agregación de sesiones (16×16 celdas). */
export const SESSION_GRID_COLS = 16;
export const SESSION_GRID_ROWS = 16;

/** Agrega fijaciones en celdas de rejilla (dwell y conteo por celda). */
export function aggregateFixations(
  fixations: GazeFixation[],
  cols = SESSION_GRID_COLS,
  rows = SESSION_GRID_ROWS,
): GazeCell[] {
  const byKey = new Map<string, GazeCell>();
  for (const f of fixations) {
    const col = Math.min(cols - 1, Math.max(0, Math.floor(f.x * cols)));
    const row = Math.min(rows - 1, Math.max(0, Math.floor(f.y * rows)));
    const key = `${col},${row}`;
    const cell = byKey.get(key) ?? { col, row, dwellMs: 0, count: 0 };
    cell.dwellMs += f.durationMs;
    cell.count += 1;
    byKey.set(key, cell);
  }
  return [...byKey.values()].sort((a, b) => a.row - b.row || a.col - b.col);
}

/** Construye la sesión guardable (v2) desde las fijaciones en vivo. */
export function sessionFromFixations(input: {
  id: string;
  createdAt: number;
  stimulusLabel: string;
  durationMs: number;
  fixations: GazeFixation[];
  validationErrorPct: number | null;
}): GazeSession {
  return {
    id: input.id,
    createdAt: input.createdAt,
    stimulusLabel: input.stimulusLabel,
    durationMs: input.durationMs,
    gridCols: SESSION_GRID_COLS,
    gridRows: SESSION_GRID_ROWS,
    cells: aggregateFixations(input.fixations),
    fixationCount: input.fixations.length,
    ttffMs: input.fixations.length ? input.fixations[0].startMs : null,
    validationErrorPct: input.validationErrorPct,
  };
}

/** Migra una sesión guardada (v1 con muestras/fijaciones crudas, o
 * v2) al formato v2 agregado. Devuelve null si no es reconocible. */
export function migrateSession(raw: unknown): GazeSession | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string") return null;
  const base = {
    id: r.id,
    createdAt: typeof r.createdAt === "number" ? r.createdAt : 0,
    stimulusLabel: typeof r.stimulusLabel === "string" ? r.stimulusLabel : "imagen",
    durationMs: typeof r.durationMs === "number" ? r.durationMs : 0,
  };
  if (Array.isArray(r.cells)) {
    const cells = (r.cells as GazeCell[]).filter(
      (c) =>
        c &&
        typeof c.col === "number" &&
        typeof c.row === "number" &&
        typeof c.dwellMs === "number" &&
        typeof c.count === "number",
    );
    return {
      ...base,
      gridCols: typeof r.gridCols === "number" ? r.gridCols : SESSION_GRID_COLS,
      gridRows: typeof r.gridRows === "number" ? r.gridRows : SESSION_GRID_ROWS,
      cells,
      fixationCount:
        typeof r.fixationCount === "number"
          ? r.fixationCount
          : cells.reduce((s, c) => s + c.count, 0),
      ttffMs: typeof r.ttffMs === "number" ? r.ttffMs : null,
      validationErrorPct:
        typeof r.validationErrorPct === "number" ? r.validationErrorPct : null,
    };
  }
  if (Array.isArray(r.fixations)) {
    const fixations = (r.fixations as GazeFixation[]).filter(
      (f) =>
        f &&
        typeof f.x === "number" &&
        typeof f.y === "number" &&
        typeof f.durationMs === "number",
    );
    return sessionFromFixations({
      ...base,
      fixations: fixations.map((f) => ({ ...f, startMs: typeof f.startMs === "number" ? f.startMs : 0 })),
      validationErrorPct: null,
    });
  }
  return null;
}

/** Centro normalizado de una celda (para mapas y dwell aproximado). */
function cellCenter(session: GazeSession, cell: GazeCell): { x: number; y: number } {
  return {
    x: (cell.col + 0.5) / session.gridCols,
    y: (cell.row + 0.5) / session.gridRows,
  };
}

/** Mapa combinado de varias sesiones (estudio multi-participante),
 * desde las celdas agregadas. */
export function combinedHeatmap(sessions: GazeSession[], w: number, h: number): Float32Array {
  const pseudo: GazeFixation[] = sessions.flatMap((s) =>
    s.cells.map((c) => {
      const center = cellCenter(s, c);
      return { x: center.x, y: center.y, startMs: 0, durationMs: c.dwellMs };
    }),
  );
  return gazeHeatmap(pseudo, w, h);
}

/** Dwell combinado por zona desde celdas agregadas (aproximado por
 * centro de celda; ttff no se conserva al agregar → null). */
export function combinedDwellByZone(sessions: GazeSession[], zones: ZoneInput[]): ZoneDwell[] {
  const totalMs = sessions.reduce(
    (s, ses) => s + ses.cells.reduce((a, c) => a + c.dwellMs, 0),
    0,
  );
  return zones.map((z) => {
    let dwellMs = 0;
    let fixationCount = 0;
    for (const ses of sessions) {
      for (const c of ses.cells) {
        const center = cellCenter(ses, c);
        if (
          center.x >= z.rect.x &&
          center.x <= z.rect.x + z.rect.w &&
          center.y >= z.rect.y &&
          center.y <= z.rect.y + z.rect.h
        ) {
          dwellMs += c.dwellMs;
          fixationCount += c.count;
        }
      }
    }
    return {
      kind: z.kind,
      dwellPct: totalMs <= 0 ? 0 : (dwellMs / totalMs) * 100,
      dwellMs,
      fixationCount,
      ttffMs: null,
    };
  });
}

export interface ZoneHitRatio {
  kind: ZoneKind;
  /** Sesiones con al menos una fijación en la zona. */
  sessionsWithHit: number;
  totalSessions: number;
  /** % de sesiones que vieron la zona (la métrica honesta del CTA). */
  hitRatioPct: number;
}

/** Puerta real del CTA: hit ratio por debajo de este % bloquea el
 * veredicto "Claro para probar". */
export const CTA_HIT_GATE_PCT = 50;

/** Hit ratio por zona sobre las sesiones guardadas (mirada real). */
export function hitRatioByZone(sessions: GazeSession[], zones: ZoneInput[]): ZoneHitRatio[] {
  return zones.map((z) => {
    let sessionsWithHit = 0;
    for (const ses of sessions) {
      const hit = ses.cells.some((c) => {
        if (c.count <= 0) return false;
        const center = cellCenter(ses, c);
        return (
          center.x >= z.rect.x &&
          center.x <= z.rect.x + z.rect.w &&
          center.y >= z.rect.y &&
          center.y <= z.rect.y + z.rect.h
        );
      });
      if (hit) sessionsWithHit++;
    }
    return {
      kind: z.kind,
      sessionsWithHit,
      totalSessions: sessions.length,
      hitRatioPct: sessions.length === 0 ? 0 : (sessionsWithHit / sessions.length) * 100,
    };
  });
}
