// Tests del motor del Mapa de calor publicitario (lib/mapaCalor.ts,
// 2026-12-19). Imágenes sintéticas deterministas: uniforme, punto
// brillante, dos focos. Se corre con `npm test` en frontend.
import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeImage,
  computeSaliency,
  findFixations,
  saliencyToRgba,
  zoneAttentionPct,
  type RgbaImage,
} from "./mapaCalor";

function makeImage(w: number, h: number, fill: (x: number, y: number) => [number, number, number]): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = fill(x, y);
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}

const uniform = makeImage(64, 64, () => [128, 128, 128]);

// Punto brillante cálido en (16, 19) sobre fondo oscuro.
const dot = makeImage(64, 64, (x, y) => {
  const d = Math.hypot(x - 16, y - 19);
  return d < 5 ? [255, 180, 40] : [24, 24, 28];
});

test("imagen uniforme: concentración baja y foco ~10%", () => {
  const a = analyzeImage(uniform);
  assert.ok(a.concentration < 0.2, `concentración ${a.concentration} debería ser baja`);
  assert.ok(a.focusPct >= 8 && a.focusPct <= 14, `foco ${a.focusPct}% debería rondar 10%`);
});

test("punto brillante: la primera fijación cae sobre el punto", () => {
  const a = analyzeImage(dot);
  assert.ok(a.fixations.length >= 1, "debe haber al menos una fijación");
  const top = a.fixations[0];
  assert.ok(Math.abs(top.x - 16 / 64) < 0.09, `x=${top.x} lejos del punto (0.25)`);
  assert.ok(Math.abs(top.y - 19 / 64) < 0.09, `y=${top.y} lejos del punto (0.30)`);
  assert.ok(a.focusPct > 25, `foco ${a.focusPct}% debería ser alto`);
  assert.ok(a.concentration > 0.3, `concentración ${a.concentration} debería superar a la uniforme`);
});

test("rejilla 3x3 y cuadrantes suman ~100%", () => {
  const a = analyzeImage(dot);
  const gridSum = a.grid3x3.reduce((s, v) => s + v, 0);
  const quadSum = a.quadrants.reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(gridSum - 100) < 0.6, `grid suma ${gridSum}`);
  assert.ok(Math.abs(quadSum - 100) < 0.6, `cuadrantes suman ${quadSum}`);
  // El punto está en la celda superior-izquierda (índice 0) y cuadrante 0.
  assert.equal(a.grid3x3.indexOf(Math.max(...a.grid3x3)), 0);
  assert.equal(a.quadrants.indexOf(Math.max(...a.quadrants)), 0);
});

test("fijaciones: máximo 5, ordenadas por fuerza, con distancia mínima", () => {
  const two = makeImage(96, 96, (x, y) => {
    const d1 = Math.hypot(x - 20, y - 20);
    const d2 = Math.hypot(x - 74, y - 70);
    if (d1 < 6) return [255, 200, 60];
    if (d2 < 6) return [240, 240, 240];
    return [30, 30, 34];
  });
  const s = computeSaliency(two);
  const fix = findFixations(s, 96, 96);
  assert.ok(fix.length >= 2 && fix.length <= 5, `fijaciones: ${fix.length}`);
  for (let i = 1; i < fix.length; i++) {
    assert.ok(fix[i - 1].strength >= fix[i].strength, "orden descendente por fuerza");
    const d = Math.hypot(fix[i].x - fix[0].x, fix[i].y - fix[0].y);
    assert.ok(d > 0.1, `fijación ${i} demasiado cerca de la primera (${d})`);
  }
});

test("índice de claridad: puntos ≤90, % 0..100 y determinista", () => {
  const a1 = analyzeImage(dot);
  const a2 = analyzeImage(dot);
  assert.deepEqual(a1.score, a2.score);
  assert.ok(a1.score.total >= 0 && a1.score.total <= a1.score.maxPoints);
  assert.ok(a1.score.maxPoints <= 90, "predictivo: máximo 90 sin comprensión");
  assert.equal(a1.score.maxPoints, 40, "sin zonas solo puntúa la base (14+10+8+8)");
  assert.ok(a1.score.pct >= 0 && a1.score.pct <= 100);
  for (const v of [a1.score.focus, a1.score.clarity, a1.score.contrast, a1.score.thirds]) {
    assert.ok(v >= 0 && v <= 100, `subpuntuación fuera de rango: ${v}`);
  }
  assert.equal(a1.score.cta, null, "sin zona CTA la subpuntuación es null");
  assert.equal(a1.score.producto, null);
  assert.equal(a1.score.orden, null, "sin zonas de la secuencia no hay orden");
  assert.equal(a1.score.textLegibility, null);
  assert.equal(a1.score.gateCta, false);
});

test("v1.1: la zona Producto mueve la nota total", () => {
  const overDot = analyzeImage(dot, [
    { kind: "producto", rect: { x: 0.14, y: 0.19, w: 0.22, h: 0.22 } },
  ]);
  const emptyCorner = analyzeImage(dot, [
    { kind: "producto", rect: { x: 0.72, y: 0.72, w: 0.22, h: 0.22 } },
  ]);
  assert.equal(overDot.score.maxPoints, 54, "base 40 + producto 14");
  assert.ok(overDot.score.producto !== null && emptyCorner.score.producto !== null);
  assert.ok(
    overDot.score.producto! > emptyCorner.score.producto! + 30,
    `producto sobre foco ${overDot.score.producto} vs esquina ${emptyCorner.score.producto}`,
  );
  assert.ok(
    overDot.score.total > emptyCorner.score.total,
    `la nota total debe moverse: ${overDot.score.total} vs ${emptyCorner.score.total}`,
  );
  const fuerte = overDot.recommendations.find((r) => r.key === "ProductoFuerte");
  assert.ok(fuerte, "producto dominante genera su recomendación con el % real");
});

test("v1.1: puerta del CTA limita el índice y fuerza veredicto revisar", () => {
  const a = analyzeImage(dot, [{ kind: "cta", rect: { x: 0.74, y: 0.74, w: 0.2, h: 0.2 } }]);
  assert.ok(a.score.ctaAttentionPct !== null && a.score.ctaAttentionPct < 6);
  assert.equal(a.score.gateCta, true);
  assert.ok(a.score.pct <= 54, `con puerta activa el % se limita: ${a.score.pct}`);
  assert.equal(a.score.verdict, "revisar");
  const rec = a.recommendations.find((r) => r.key === "CtaPuerta");
  assert.ok(rec, "la puerta genera su recomendación");
  assert.equal(rec.params.umbral, 6);
  // CTA sobre el foco: sin puerta.
  const b = analyzeImage(dot, [{ kind: "cta", rect: { x: 0.14, y: 0.19, w: 0.22, h: 0.22 } }]);
  assert.equal(b.score.gateCta, false);
});

test("v1.1: orden de lectura Titular → Producto → Precio → CTA", () => {
  // Tres focos: titular arriba-izq, producto centro, CTA abajo-der.
  const three = makeImage(96, 96, (x, y) => {
    if (Math.hypot(x - 18, y - 16) < 6) return [255, 210, 80];
    if (Math.hypot(x - 48, y - 48) < 6) return [245, 245, 245];
    if (Math.hypot(x - 78, y - 80) < 6) return [255, 170, 60];
    return [26, 26, 30];
  });
  const good = analyzeImage(three, [
    { kind: "texto", rect: { x: 0.08, y: 0.06, w: 0.24, h: 0.22 } },
    { kind: "producto", rect: { x: 0.38, y: 0.38, w: 0.24, h: 0.22 } },
    { kind: "cta", rect: { x: 0.7, y: 0.72, w: 0.24, h: 0.22 } },
  ]);
  const bad = analyzeImage(three, [
    { kind: "cta", rect: { x: 0.08, y: 0.06, w: 0.24, h: 0.22 } },
    { kind: "producto", rect: { x: 0.38, y: 0.38, w: 0.24, h: 0.22 } },
    { kind: "texto", rect: { x: 0.7, y: 0.72, w: 0.24, h: 0.22 } },
  ]);
  assert.ok(good.score.orden !== null && bad.score.orden !== null);
  assert.ok(
    good.score.orden! > bad.score.orden! + 30,
    `orden bueno ${good.score.orden} vs malo ${bad.score.orden}`,
  );
  assert.ok(good.score.total > bad.score.total, "el orden mueve la nota");
});

test("v1.1: Precio y Logo puntúan; imagen uniforme cae en revisar", () => {
  const a = analyzeImage(dot, [
    { kind: "precio", rect: { x: 0.72, y: 0.72, w: 0.2, h: 0.2 } },
    { kind: "logo", rect: { x: 0.14, y: 0.19, w: 0.22, h: 0.22 } },
  ]);
  assert.ok(a.score.precio !== null && a.score.precio < 30, "precio en zona muerta puntúa bajo");
  assert.ok(a.score.logo !== null && a.score.logo < 60, "logo sobre el foco roba y puntúa bajo");
  assert.ok(a.recommendations.some((r) => r.key === "PrecioInvisible"));
  const u = analyzeImage(uniform);
  assert.equal(u.score.verdict, "revisar");
  assert.ok(u.score.pct < 55);
});

test("zonas: la zona sobre el foco recibe más atención que una vacía", () => {
  const s = computeSaliency(dot);
  const overDot = zoneAttentionPct(s, 64, 64, { x: 0.14, y: 0.19, w: 0.22, h: 0.22 });
  const empty = zoneAttentionPct(s, 64, 64, { x: 0.72, y: 0.72, w: 0.22, h: 0.22 });
  assert.ok(overDot > empty + 10, `sobre foco ${overDot}% vs vacía ${empty}%`);
  const a = analyzeImage(dot, [
    { kind: "cta", rect: { x: 0.72, y: 0.72, w: 0.22, h: 0.22 } },
    { kind: "producto", rect: { x: 0.14, y: 0.19, w: 0.22, h: 0.22 } },
  ]);
  assert.ok(a.score.cta !== null && a.score.cta >= 0 && a.score.cta <= 100);
  const ctaRec = a.recommendations.find((r) => r.key === "CtaLejosDelFoco" || r.key === "CtaDebil");
  assert.ok(ctaRec, "debe recomendar sobre el CTA lejos del foco");
  assert.ok(typeof ctaRec.params.pct === "number", "la recomendación cita el % real");
});

test("saliencyToRgba: tamaño correcto y alfa creciente con la saliencia", () => {
  const s = computeSaliency(dot);
  const rgba = saliencyToRgba(s, 64, 64);
  assert.equal(rgba.length, 64 * 64 * 4);
  const centerIdx = (19 * 64 + 16) * 4 + 3;
  const cornerIdx = (60 * 64 + 60) * 4 + 3;
  assert.ok(rgba[centerIdx] > rgba[cornerIdx], "el foco debe ser más opaco que la esquina");
});

test("recomendaciones: siempre al menos una, con parámetros numéricos", () => {
  for (const img of [uniform, dot]) {
    const a = analyzeImage(img);
    assert.ok(a.recommendations.length >= 1);
    for (const r of a.recommendations) {
      assert.ok(r.key.length > 0);
      for (const v of Object.values(r.params)) assert.ok(Number.isFinite(v));
    }
  }
});
