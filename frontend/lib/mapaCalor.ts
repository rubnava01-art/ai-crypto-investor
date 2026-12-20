// Mapa de calor publicitario (2026-12-19, pedido de Rubén): motor de
// análisis de atención visual para imágenes, fotogramas de video y
// capturas web. Módulo PURO (sin React ni DOM): recibe píxeles RGBA ya
// reducidos por la UI y devuelve saliencia, fijaciones, métricas,
// zonas y puntuación. Todo corre en el navegador; las imágenes nunca
// salen del dispositivo.
//
// HONESTIDAD: es una ESTIMACIÓN algorítmica de atención (contraste
// local, bordes, color, sesgo al centro y una heurística simple de
// tonos de piel). No es eye-tracking real ni garantiza ventas. La UI
// lo declara con esa frase exacta.
//
// v1.1 (2026-12-19, kit de lanzamiento): la nota se renombra a
// "Índice de claridad visual" (mide si lo importante se ve rápido;
// no predice ventas), las zonas Producto/Precio/Logo mueven la nota
// con pesos declarados, se suma el orden de lectura estimado
// (Titular → Producto → Precio → CTA) y una puerta del CTA: si el
// botón recibe menos del umbral de atención, el índice se limita y
// el veredicto no puede pasar de "Revisar antes de pautar". En modo
// predictivo el máximo es 90: la comprensión (10 pts) queda "sin
// datos" porque solo se mide con sesiones reales.

export interface RgbaImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** Fijación probable: x/y normalizados 0..1, fuerza 0..1. */
export interface Fixation {
  x: number;
  y: number;
  strength: number;
}

/** Rectángulo normalizado 0..1 (origen arriba-izquierda). */
export interface ZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ZoneKind = "producto" | "cta" | "logo" | "texto" | "precio";

export interface ZoneInput {
  kind: ZoneKind;
  rect: ZoneRect;
}

export interface ZoneResult {
  kind: ZoneKind;
  rect: ZoneRect;
  /** % de la atención total que cae dentro de la zona. */
  attentionPct: number;
  /** Contraste local medio dentro de la zona, 0..1. */
  contrast: number;
  verdict: "alto" | "medio" | "bajo";
}

/** Veredicto del Índice de claridad visual (bandas v1.1). */
export type ClarityVerdict = "claro" | "friccion" | "revisar";

/** Pesos declarados del índice (puntos). Suman 90 en modo
 * predictivo; los 10 restantes son comprensión, "sin datos" hasta
 * medir sesiones reales con la pregunta de 5 segundos. */
export const CLARITY_WEIGHTS = {
  focus: 14,
  clarity: 10,
  contrast: 8,
  thirds: 8,
  producto: 14,
  cta: 14,
  orden: 8,
  precio: 4,
  logo: 2,
  textLegibility: 8,
} as const;

/** Máximo del índice en modo predictivo (sin comprensión). */
export const CLARITY_MAX_PREDICTIVE = 90;

/** Puerta del CTA: por debajo de este % de atención estimada, el
 * índice se limita a 54 y el veredicto es "revisar". */
export const CTA_GATE_MIN_PCT = 6;
export const CTA_GATE_CAP = 54;

export interface ScoreBreakdown {
  /** Puntos ganados del índice (≤ maxPoints). */
  total: number;
  /** Máximo medible con las zonas marcadas (≤90 en predictivo). */
  maxPoints: number;
  /** total/maxPoints en % (0..100), con la puerta CTA aplicada. */
  pct: number;
  verdict: ClarityVerdict;
  /** true si la puerta del CTA está activa. */
  gateCta: boolean;
  /** % de atención del CTA (null sin zona CTA). */
  ctaAttentionPct: number | null;
  focus: number;
  clarity: number;
  contrast: number;
  thirds: number;
  /** Subpuntuaciones 0..100; null si la zona no está marcada. */
  producto: number | null;
  cta: number | null;
  /** Orden de lectura estimado; null con <2 zonas de la secuencia. */
  orden: number | null;
  precio: number | null;
  logo: number | null;
  textLegibility: number | null;
}

/** Recomendación por reglas: la UI la renderiza con i18n (clave
 * herramientas.mcRec<Key> y parámetros {nombre}). Cada recomendación
 * cita el número real que la dispara. */
export interface Recommendation {
  key: string;
  params: Record<string, number>;
}

export interface HeatmapAnalysis {
  width: number;
  height: number;
  /** Saliencia normalizada 0..1 por píxel (suavizada). */
  saliency: Float32Array;
  /** Hasta 5 fijaciones, de mayor a menor fuerza. */
  fixations: Fixation[];
  /** % de la masa de atención en el 10 % de píxeles más calientes. */
  focusPct: number;
  /** Concentración 0..1 (1 = toda la atención en un punto). */
  concentration: number;
  /** % de atención por celda de tercios (9, orden fila-mayor). */
  grid3x3: number[];
  /** % por cuadrante [sup-izq, sup-der, inf-izq, inf-der]. */
  quadrants: number[];
  /** Luminancia, saturación y contraste local medios, 0..1. */
  meanLuminance: number;
  meanSaturation: number;
  meanContrast: number;
  /** Balance -1..1: positivo = la atención pesa a la derecha/abajo. */
  balanceLR: number;
  balanceTB: number;
  /** Centroide de la atención, normalizado. */
  focusCenter: { x: number; y: number };
  score: ScoreBreakdown;
  zones: ZoneResult[];
  recommendations: Recommendation[];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp100 = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/** Blur de caja separable sobre un mapa Float32Array (radio en px). */
function boxBlur(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const win = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -radius; x <= radius; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / win;
      const xa = Math.min(w - 1, x + radius + 1);
      const xs = Math.max(0, x - radius);
      acc += src[y * w + xa] - src[y * w + xs];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -radius; y <= radius; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / win;
      const ya = Math.min(h - 1, y + radius + 1);
      const ys = Math.max(0, y - radius);
      acc += tmp[ya * w + x] - tmp[ys * w + x];
    }
  }
  return out;
}

/** Normaliza un mapa contra su mediana (piso) y su percentil 99
 * (techo): un fondo constante queda en 0 en vez de saturar a 1, y un
 * píxel extremo no aplasta el resto. */
function normalize(map: Float32Array): Float32Array {
  const sorted = Float32Array.from(map).sort();
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
  const out = new Float32Array(map.length);
  const range = p99 - p50;
  if (range <= 1e-9) return out;
  for (let i = 0; i < map.length; i++) out[i] = clamp01((map[i] - p50) / range);
  return out;
}

/**
 * Saliencia por píxel: contraste local contra blur, densidad de
 * bordes (Sobel), saturación, realce de colores cálidos, heurística
 * de tonos de piel y sesgo suave al centro. Determinista.
 */
export function computeSaliency(img: RgbaImage): Float32Array {
  const { data, width: w, height: h } = img;
  const n = w * h;
  const lum = new Float32Array(n);
  const sat = new Float32Array(n);
  const warm = new Float32Array(n);
  const skin = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sat[i] = mx === 0 ? 0 : (mx - mn) / mx;
    // Cálidos: rojo dominante con verde medio y azul bajo.
    warm[i] = clamp01((r - b) * 1.4) * clamp01(1 - Math.abs(g - r * 0.55) * 2.2);
    // Heurística simple de tono de piel (rango YCbCr clásico,
    // simplificado): los rostros atraen la mirada.
    const cb = 0.5 + (b - lum[i]) * 0.564;
    const cr = 0.5 + (r - lum[i]) * 0.713;
    skin[i] =
      cb > 0.35 && cb < 0.48 && cr > 0.53 && cr < 0.68 && r > g && g > b ? 0.8 : 0;
  }

  const blurRadius = Math.max(2, Math.round(Math.min(w, h) / 24));
  const blurred = boxBlur(lum, w, h, blurRadius);
  const localContrast = new Float32Array(n);
  for (let i = 0; i < n; i++) localContrast[i] = Math.abs(lum[i] - blurred[i]);

  // Sobel sobre luminancia.
  const edges = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -lum[i - w - 1] - 2 * lum[i - 1] - lum[i + w - 1] +
        lum[i - w + 1] + 2 * lum[i + 1] + lum[i + w + 1];
      const gy =
        -lum[i - w - 1] - 2 * lum[i - w] - lum[i - w + 1] +
        lum[i + w - 1] + 2 * lum[i + w] + lum[i + w + 1];
      edges[i] = Math.hypot(gx, gy);
    }
  }
  const edgeDensity = boxBlur(edges, w, h, Math.max(1, Math.round(Math.min(w, h) / 48)));

  const cN = normalize(localContrast);
  const eN = normalize(edgeDensity);
  const sN = normalize(sat);

  const out = new Float32Array(n);
  const cx = w / 2;
  const cy = h / 2;
  const sigma = Math.min(w, h) * 0.42;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const dx = x - cx;
      const dy = y - cy;
      const center = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
      const base =
        0.32 * cN[i] + 0.26 * eN[i] + 0.16 * sN[i] + 0.12 * warm[i] + 0.14 * skin[i];
      out[i] = base * (0.72 + 0.28 * center);
    }
  }
  return normalize(boxBlur(out, w, h, Math.max(1, Math.round(Math.min(w, h) / 64))));
}

/** Fijaciones: máximos locales voraces con supresión por distancia. */
export function findFixations(saliency: Float32Array, w: number, h: number, max = 5): Fixation[] {
  const work = saliency.slice();
  const minDist = Math.max(6, Math.min(w, h) * 0.14);
  const result: Fixation[] = [];
  let firstStrength = 0;
  for (let k = 0; k < max; k++) {
    let best = -1;
    let bestVal = 0;
    for (let i = 0; i < work.length; i++) {
      if (work[i] > bestVal) {
        bestVal = work[i];
        best = i;
      }
    }
    if (best < 0 || bestVal <= 0) break;
    if (k === 0) firstStrength = bestVal;
    if (k > 0 && bestVal < firstStrength * 0.22) break;
    const bx = best % w;
    const by = Math.floor(best / w);
    result.push({ x: (bx + 0.5) / w, y: (by + 0.5) / h, strength: bestVal });
    const r2 = minDist * minDist;
    const x0 = Math.max(0, Math.floor(bx - minDist));
    const x1 = Math.min(w - 1, Math.ceil(bx + minDist));
    const y0 = Math.max(0, Math.floor(by - minDist));
    const y1 = Math.min(h - 1, Math.ceil(by + minDist));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - bx;
        const dy = y - by;
        if (dx * dx + dy * dy <= r2) work[y * w + x] = 0;
      }
    }
  }
  return result;
}

/** % de la masa de saliencia dentro de un rectángulo normalizado. */
export function zoneAttentionPct(saliency: Float32Array, w: number, h: number, rect: ZoneRect): number {
  let total = 0;
  let inside = 0;
  const x0 = Math.floor(rect.x * w);
  const x1 = Math.min(w, Math.ceil((rect.x + rect.w) * w));
  const y0 = Math.floor(rect.y * h);
  const y1 = Math.min(h, Math.ceil((rect.y + rect.h) * h));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = saliency[y * w + x];
      total += v;
      if (x >= x0 && x < x1 && y >= y0 && y < y1) inside += v;
    }
  }
  return total <= 0 ? 0 : (inside / total) * 100;
}

function zoneContrast(img: RgbaImage, rect: ZoneRect): number {
  const { data, width: w, height: h } = img;
  const x0 = Math.floor(rect.x * w);
  const x1 = Math.min(w, Math.ceil((rect.x + rect.w) * w));
  const y0 = Math.floor(rect.y * h);
  const y1 = Math.min(h, Math.ceil((rect.y + rect.h) * h));
  let sum = 0;
  let sum2 = 0;
  let count = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      sum += lum;
      sum2 += lum * lum;
      count++;
    }
  }
  if (count === 0) return 0;
  const mean = sum / count;
  const variance = Math.max(0, sum2 / count - mean * mean);
  // Desviación típica de luminancia: texto legible sobre fondo da
  // valores altos; zona plana da ~0.
  return clamp01(Math.sqrt(variance) * 3.2);
}

const THIRDS_POINTS = [
  { x: 1 / 3, y: 1 / 3 },
  { x: 2 / 3, y: 1 / 3 },
  { x: 1 / 3, y: 2 / 3 },
  { x: 2 / 3, y: 2 / 3 },
];

function thirdsScore(fix: Fixation | undefined): number {
  if (!fix) return 0;
  let best = Infinity;
  for (const p of THIRDS_POINTS) {
    best = Math.min(best, Math.hypot(fix.x - p.x, fix.y - p.y));
  }
  // 0.5 de distancia normalizada ≈ foco en una esquina.
  return clamp100((1 - best / 0.5) * 100);
}

/** Rampa lineal declarada: 0 en `lo`, 100 en `hi` (lo < hi). */
function ramp(v: number, lo: number, hi: number): number {
  if (v <= lo) return 0;
  if (v >= hi) return 100;
  return ((v - lo) / (hi - lo)) * 100;
}

/** Índice (0-based) de la primera fijación dentro de la zona, o
 * Infinity si ninguna fijación cae en ella. */
function firstFixationIndex(fixations: Fixation[], rect: ZoneRect): number {
  const idx = fixations.findIndex(
    (f) => f.x >= rect.x && f.x <= rect.x + rect.w && f.y >= rect.y && f.y <= rect.y + rect.h,
  );
  return idx === -1 ? Infinity : idx;
}

/** Secuencia de lectura ideal: Titular → Producto → Precio → CTA
 * (la zona "texto" es el titular). */
export const READING_ORDER: ZoneKind[] = ["texto", "producto", "precio", "cta"];

/**
 * Orden de lectura estimado (0..100): fracción de pares de la
 * secuencia ideal que la ruta de fijaciones respeta. Una zona nunca
 * fijada cuenta como leída al final (Infinity); si ninguna de las
 * dos se fija, el par puntúa 0. null con menos de 2 zonas de la
 * secuencia marcadas.
 */
export function readingOrderScore(fixations: Fixation[], zones: ZoneResult[]): number | null {
  const marked = READING_ORDER.map((kind) => zones.find((z) => z.kind === kind)).filter(
    (z): z is ZoneResult => z !== undefined,
  );
  if (marked.length < 2) return null;
  const idx = marked.map((z) => firstFixationIndex(fixations, z.rect));
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < marked.length; i++) {
    for (let j = i + 1; j < marked.length; j++) {
      pairs++;
      const a = idx[i];
      const b = idx[j];
      if (a === Infinity && b === Infinity) sum += 0;
      else if (a < b) sum += 1;
      else if (a === b) sum += 0.5;
    }
  }
  return pairs === 0 ? null : clamp100((sum / pairs) * 100);
}

/** Logo: ideal que reciba algo de atención sin dominar. Anclas
 * (% atención → puntos): 0→40, 3→100, 12→100, 20→70, 30→40, 45→15. */
function logoScore(attentionPct: number): number {
  const anchors: [number, number][] = [
    [0, 40],
    [3, 100],
    [12, 100],
    [20, 70],
    [30, 40],
    [45, 15],
  ];
  if (attentionPct <= 0) return 40;
  for (let i = 1; i < anchors.length; i++) {
    const [x1, y1] = anchors[i];
    if (attentionPct <= x1) {
      const [x0, y0] = anchors[i - 1];
      return clamp100(y0 + ((attentionPct - x0) / (x1 - x0)) * (y1 - y0));
    }
  }
  return 15;
}

function buildRecommendations(
  a: Omit<HeatmapAnalysis, "recommendations" | "score" | "zones">,
  zones: ZoneResult[],
  extras: { gateCta: boolean; orden: number | null },
): Recommendation[] {
  const recs: Recommendation[] = [];
  const top = a.fixations[0];
  const cta = zones.find((z) => z.kind === "cta");
  const texto = zones.find((z) => z.kind === "texto");
  const logo = zones.find((z) => z.kind === "logo");
  const producto = zones.find((z) => z.kind === "producto");
  const precio = zones.find((z) => z.kind === "precio");

  // La puerta del CTA manda: es la primera recomendación.
  if (extras.gateCta && cta) {
    recs.push({
      key: "CtaPuerta",
      params: { pct: Math.round(cta.attentionPct), umbral: CTA_GATE_MIN_PCT },
    });
  }
  if (extras.orden !== null && extras.orden < 50) {
    recs.push({ key: "OrdenLectura", params: { orden: extras.orden } });
  }
  if (precio && precio.attentionPct < 2) {
    recs.push({ key: "PrecioInvisible", params: { pct: Math.round(precio.attentionPct) } });
  }
  if (logo && logo.attentionPct < 1) {
    recs.push({ key: "LogoInvisible", params: { pct: Math.round(logo.attentionPct) } });
  }

  if (cta && top) {
    const cx = cta.rect.x + cta.rect.w / 2;
    const cy = cta.rect.y + cta.rect.h / 2;
    const dist = Math.hypot(top.x - cx, top.y - cy);
    if (cta.attentionPct < 8 && dist > 0.3) {
      recs.push({
        key: "CtaLejosDelFoco",
        params: { pct: Math.round(cta.attentionPct), dist: Math.round(dist * 100) },
      });
    } else if (cta.attentionPct >= 15) {
      recs.push({ key: "CtaFuerte", params: { pct: Math.round(cta.attentionPct) } });
    } else if (cta.attentionPct < 8) {
      recs.push({ key: "CtaDebil", params: { pct: Math.round(cta.attentionPct) } });
    }
  }
  if (!cta && top) {
    recs.push({
      key: "ColocaCtaEnFoco",
      params: { x: Math.round(top.x * 100), y: Math.round(top.y * 100), pct: Math.round(a.focusPct) },
    });
  }
  if (producto && producto.attentionPct < 10) {
    recs.push({ key: "ProductoPocoVisible", params: { pct: Math.round(producto.attentionPct) } });
  } else if (producto && producto.attentionPct >= 25) {
    recs.push({ key: "ProductoFuerte", params: { pct: Math.round(producto.attentionPct) } });
  }
  if (logo && logo.attentionPct > 18) {
    recs.push({ key: "LogoRobaAtencion", params: { pct: Math.round(logo.attentionPct) } });
  }
  if (texto && texto.contrast < 0.35) {
    recs.push({ key: "TextoBajoContraste", params: { pct: Math.round(texto.contrast * 100) } });
  }
  if (a.concentration < 0.25) {
    recs.push({ key: "AtencionDispersa", params: { pct: Math.round(a.focusPct) } });
  } else if (a.focusPct >= 35) {
    recs.push({ key: "FocoClaro", params: { pct: Math.round(a.focusPct) } });
  }
  if (a.meanContrast < 0.12) {
    recs.push({ key: "ContrasteGeneralBajo", params: { pct: Math.round(a.meanContrast * 100) } });
  }
  if (top && (top.x < 0.14 || top.x > 0.86 || top.y < 0.14 || top.y > 0.86)) {
    recs.push({
      key: "FocoEnEsquina",
      params: { x: Math.round(top.x * 100), y: Math.round(top.y * 100) },
    });
  }
  if (a.meanSaturation < 0.18 && a.concentration < 0.4) {
    recs.push({ key: "ColorApagado", params: { pct: Math.round(a.meanSaturation * 100) } });
  }
  if (recs.length === 0) {
    recs.push({ key: "Equilibrado", params: { pct: Math.round(a.focusPct) } });
  }
  return recs.slice(0, 5);
}

/** Análisis completo de una imagen reducida (la UI reduce a ~320 px). */
export function analyzeImage(img: RgbaImage, zones: ZoneInput[] = []): HeatmapAnalysis {
  const { data, width: w, height: h } = img;
  const n = w * h;
  const saliency = computeSaliency(img);
  // Imagen sin señal de atención (uniforme): distribución plana, para
  // que foco ≈10 % y concentración ≈0 en vez de divisiones por cero.
  let salMax = 0;
  for (let i = 0; i < n; i++) if (saliency[i] > salMax) salMax = saliency[i];
  const flat = salMax < 1e-6;
  if (flat) saliency.fill(1);
  const fixations = flat ? [] : findFixations(saliency, w, h);

  let total = 0;
  let lumSum = 0;
  let satSum = 0;
  for (let i = 0; i < n; i++) {
    total += saliency[i];
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    lumSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    satSum += mx === 0 ? 0 : (mx - mn) / mx;
  }

  // Foco: masa en el 10 % de píxeles más calientes.
  const sorted = Float32Array.from(saliency).sort().reverse();
  const topCount = Math.max(1, Math.floor(n * 0.1));
  let topMass = 0;
  for (let i = 0; i < topCount; i++) topMass += sorted[i];
  const focusPct = total <= 0 ? 0 : (topMass / total) * 100;

  // Concentración: 1 - entropía normalizada de la distribución.
  let entropy = 0;
  if (total > 0) {
    for (let i = 0; i < n; i++) {
      const p = saliency[i] / total;
      if (p > 0) entropy -= p * Math.log(p);
    }
  }
  const concentration = total <= 0 ? 0 : clamp01(1 - entropy / Math.log(n));

  const grid3x3 = new Array(9).fill(0);
  const quadrants = new Array(4).fill(0);
  let cxSum = 0;
  let cySum = 0;
  let leftMass = 0;
  let topMass2 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = saliency[y * w + x];
      if (v <= 0) continue;
      const gx = Math.min(2, Math.floor((x / w) * 3));
      const gy = Math.min(2, Math.floor((y / h) * 3));
      grid3x3[gy * 3 + gx] += v;
      quadrants[(y >= h / 2 ? 2 : 0) + (x >= w / 2 ? 1 : 0)] += v;
      cxSum += v * ((x + 0.5) / w);
      cySum += v * ((y + 0.5) / h);
      if (x < w / 2) leftMass += v;
      if (y < h / 2) topMass2 += v;
    }
  }
  const toPct = (v: number) => (total <= 0 ? 0 : (v / total) * 100);

  // Contraste local medio (misma base que la saliencia).
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
  }
  const blurred = boxBlur(lum, w, h, Math.max(2, Math.round(Math.min(w, h) / 24)));
  let contrastSum = 0;
  for (let i = 0; i < n; i++) contrastSum += Math.abs(lum[i] - blurred[i]);

  const zoneResults: ZoneResult[] = zones.map((z) => {
    const attentionPct = zoneAttentionPct(saliency, w, h, z.rect);
    const contrast = zoneContrast(img, z.rect);
    return {
      kind: z.kind,
      rect: z.rect,
      attentionPct,
      contrast,
      verdict: attentionPct >= 15 ? "alto" : attentionPct >= 6 ? "medio" : "bajo",
    };
  });

  const ctaZone = zoneResults.find((z) => z.kind === "cta");
  const textoZone = zoneResults.find((z) => z.kind === "texto");
  const productoZone = zoneResults.find((z) => z.kind === "producto");
  const precioZone = zoneResults.find((z) => z.kind === "precio");
  const logoZone = zoneResults.find((z) => z.kind === "logo");

  const focusScore = clamp100(((focusPct - 10) / 30) * 100);
  const clarityScore = clamp100(concentration * 130);
  const contrastScore = clamp100((contrastSum / n / 0.22) * 100);
  const thirds = thirdsScore(fixations[0]);
  // Producto: rampa de atención (0 en ≤3 %, 100 en ≥25 %) + 10 si la
  // primera fijación cae en el producto.
  const productoScore = productoZone
    ? clamp100(
        ramp(productoZone.attentionPct, 3, 25) +
          (firstFixationIndex(fixations, productoZone.rect) === 0 ? 10 : 0),
      )
    : null;
  // CTA: atención + contraste + 10 si aparece entre las 2 primeras
  // fijaciones (descubrimiento temprano).
  const ctaScore = ctaZone
    ? clamp100(
        (ctaZone.attentionPct / 22) * 70 +
          ctaZone.contrast * 30 +
          (firstFixationIndex(fixations, ctaZone.rect) <= 1 ? 10 : 0),
      )
    : null;
  const ordenScore = readingOrderScore(fixations, zoneResults);
  const precioScore = precioZone ? clamp100(ramp(precioZone.attentionPct, 1, 10)) : null;
  const logoScoreValue = logoZone ? logoScore(logoZone.attentionPct) : null;
  const textScore = textoZone ? clamp100(textoZone.contrast * 130) : null;

  // Índice de claridad visual: puntos ganados sobre los pesos
  // declarados de lo medible (máx. 90 en predictivo).
  const parts: [number, number][] = [
    [focusScore, CLARITY_WEIGHTS.focus],
    [clarityScore, CLARITY_WEIGHTS.clarity],
    [contrastScore, CLARITY_WEIGHTS.contrast],
    [thirds, CLARITY_WEIGHTS.thirds],
  ];
  if (productoScore !== null) parts.push([productoScore, CLARITY_WEIGHTS.producto]);
  if (ctaScore !== null) parts.push([ctaScore, CLARITY_WEIGHTS.cta]);
  if (ordenScore !== null) parts.push([ordenScore, CLARITY_WEIGHTS.orden]);
  if (precioScore !== null) parts.push([precioScore, CLARITY_WEIGHTS.precio]);
  if (logoScoreValue !== null) parts.push([logoScoreValue, CLARITY_WEIGHTS.logo]);
  if (textScore !== null) parts.push([textScore, CLARITY_WEIGHTS.textLegibility]);
  const maxPoints = parts.reduce((s, [, wt]) => s + wt, 0);
  const totalScore = Math.round(parts.reduce((s, [v, wt]) => s + (v / 100) * wt, 0));
  let pct = maxPoints <= 0 ? 0 : clamp100((totalScore / maxPoints) * 100);

  // Puerta del CTA: un botón que casi nadie mira es un fallo, no un
  // promedio — el índice se limita y el veredicto es "revisar".
  const gateCta = ctaZone !== undefined && ctaZone.attentionPct < CTA_GATE_MIN_PCT;
  if (gateCta) pct = Math.min(pct, CTA_GATE_CAP);
  const verdict: ClarityVerdict = gateCta
    ? "revisar"
    : pct >= 75
      ? "claro"
      : pct >= 55
        ? "friccion"
        : "revisar";

  const partial: Omit<HeatmapAnalysis, "recommendations" | "score" | "zones"> = {
    width: w,
    height: h,
    saliency,
    fixations,
    focusPct,
    concentration,
    grid3x3: grid3x3.map(toPct),
    quadrants: quadrants.map(toPct),
    meanLuminance: lumSum / n,
    meanSaturation: satSum / n,
    meanContrast: contrastSum / n,
    balanceLR: total <= 0 ? 0 : (total - 2 * leftMass) / total,
    balanceTB: total <= 0 ? 0 : (total - 2 * topMass2) / total,
    focusCenter: {
      x: total <= 0 ? 0.5 : cxSum / total,
      y: total <= 0 ? 0.5 : cySum / total,
    },
  };

  return {
    ...partial,
    score: {
      total: totalScore,
      maxPoints,
      pct,
      verdict,
      gateCta,
      ctaAttentionPct: ctaZone ? ctaZone.attentionPct : null,
      focus: focusScore,
      clarity: clarityScore,
      contrast: contrastScore,
      thirds,
      producto: productoScore,
      cta: ctaScore,
      orden: ordenScore,
      precio: precioScore,
      logo: logoScoreValue,
      textLegibility: textScore,
    },
    zones: zoneResults,
    recommendations: buildRecommendations(partial, zoneResults, { gateCta, orden: ordenScore }),
  };
}

/** Colormap tipo turbo simplificado: azul → cian → verde → amarillo
 * → rojo, con alfa creciente. Devuelve RGBA listo para ImageData. */
export function saliencyToRgba(saliency: Float32Array, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  const stops: [number, number, number][] = [
    [30, 60, 200],
    [0, 190, 220],
    [40, 200, 90],
    [240, 220, 40],
    [230, 60, 30],
  ];
  for (let i = 0; i < saliency.length; i++) {
    const v = clamp01(saliency[i]);
    const pos = v * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(pos));
    const frac = pos - idx;
    const [r0, g0, b0] = stops[idx];
    const [r1, g1, b1] = stops[idx + 1];
    out[i * 4] = r0 + (r1 - r0) * frac;
    out[i * 4 + 1] = g0 + (g1 - g0) * frac;
    out[i * 4 + 2] = b0 + (b1 - b0) * frac;
    out[i * 4 + 3] = Math.round(40 + v * 215);
  }
  return out;
}
