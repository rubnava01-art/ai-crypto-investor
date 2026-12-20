// Tests del módulo puro de eye-tracking (lib/eyeTracking.ts,
// 2026-12-19): calibración con mapeo sintético conocido, fijaciones
// I-DT, dwell por zona, mapa combinado y rasgos de iris desde
// landmarks sintéticos. Cámara/MediaPipe no se testean aquí.
import test from "node:test";
import assert from "node:assert/strict";
import {
  applyCalibration,
  aggregateFixations,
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
  CALIBRATION_POINTS,
  VALIDATION_POINTS,
  type CalibrationSample,
  type FaceLandmark,
  type GazeSample,
  type GazeSession,
} from "./eyeTracking";

// Mapeo "verdadero" sintético: pantalla = f(iris) cuadrático conocido.
function trueMap(u: number, v: number) {
  return {
    x: 0.08 + 0.84 * u + 0.05 * (u - 0.5) * (v - 0.5),
    y: 0.1 + 0.8 * v - 0.04 * (u - 0.5) * (u - 0.5),
  };
}

function syntheticCalibration(): CalibrationSample[] {
  const samples: CalibrationSample[] = [];
  for (const p of CALIBRATION_POINTS) {
    // Invertir trueMap de forma aproximada: buscamos (u,v) por rejilla.
    let best = { u: 0.5, v: 0.5, d: Infinity };
    for (let u = 0.05; u <= 0.95; u += 0.005) {
      for (let v = 0.05; v <= 0.95; v += 0.005) {
        const m = trueMap(u, v);
        const d = Math.hypot(m.x - p.x, m.y - p.y);
        if (d < best.d) best = { u, v, d };
      }
    }
    // 4 muestras por punto con ruido pequeño determinista.
    for (let k = 0; k < 4; k++) {
      const nu = best.u + (k % 2 === 0 ? 0.004 : -0.004);
      const nv = best.v + (k < 2 ? 0.004 : -0.004);
      samples.push({ features: [nu, nv, 0, 0], target: { x: p.x, y: p.y } });
    }
  }
  return samples;
}

test("calibración: recupera el mapeo sintético dentro de tolerancia", () => {
  const samples = syntheticCalibration();
  const model = fitCalibration(samples);
  assert.ok(model, "el modelo debe ajustarse");
  const err = calibrationErrorPct(model, samples);
  assert.ok(err < 3, `error medio ${err.toFixed(2)}% debería ser < 3%`);
  // Punto nuevo no usado en el ajuste (centro-derecha).
  const probe = trueMap(0.72, 0.4);
  const pred = applyCalibration(model, [0.72, 0.4, 0, 0]);
  assert.ok(Math.abs(pred.x - probe.x) < 0.05, `x predicha ${pred.x} vs real ${probe.x}`);
  assert.ok(Math.abs(pred.y - probe.y) < 0.05, `y predicha ${pred.y} vs real ${probe.y}`);
});

test("calibración: menos de 9 muestras no ajusta", () => {
  assert.equal(fitCalibration(syntheticCalibration().slice(0, 5)), null);
});

// Muestras: fijación en (0.3, 0.3) 0–400 ms, sacada, fijación en
// (0.7, 0.6) 500–1100 ms, ruido breve en (0.1, 0.9) 1200–1250 ms.
function syntheticGaze(): GazeSample[] {
  const samples: GazeSample[] = [];
  for (let t = 0; t <= 400; t += 33) samples.push({ x: 0.3 + ((t / 33) % 3) * 0.004, y: 0.3, t });
  samples.push({ x: 0.5, y: 0.45, t: 450 });
  for (let t = 500; t <= 1100; t += 33) samples.push({ x: 0.7, y: 0.6 + ((t / 33) % 2) * 0.005, t });
  samples.push({ x: 0.1, y: 0.9, t: 1200 });
  samples.push({ x: 0.1, y: 0.9, t: 1250 });
  return samples;
}

test("fijaciones I-DT: detecta 2 fijaciones y descarta el ruido breve", () => {
  const fix = computeFixations(syntheticGaze());
  assert.equal(fix.length, 2, `fijaciones: ${fix.length}`);
  assert.ok(Math.abs(fix[0].x - 0.3) < 0.02 && Math.abs(fix[0].y - 0.3) < 0.02);
  assert.ok(fix[0].durationMs >= 350, `duración 1ª: ${fix[0].durationMs}`);
  assert.ok(Math.abs(fix[1].x - 0.7) < 0.02 && Math.abs(fix[1].y - 0.6) < 0.02);
  assert.ok(fix[1].durationMs > fix[0].durationMs, "la segunda fijación dura más");
});

test("dwell por zona y tiempo a la primera fijación", () => {
  const fix = computeFixations(syntheticGaze());
  const zones = [
    { kind: "cta" as const, rect: { x: 0.6, y: 0.5, w: 0.25, h: 0.25 } },
    { kind: "logo" as const, rect: { x: 0.02, y: 0.02, w: 0.15, h: 0.15 } },
  ];
  const dwell = dwellByZone(fix, zones);
  const cta = dwell.find((d) => d.kind === "cta")!;
  const logo = dwell.find((d) => d.kind === "logo")!;
  assert.ok(cta.dwellPct > 55, `dwell CTA ${cta.dwellPct}% debería dominar`);
  assert.equal(cta.fixationCount, 1);
  assert.equal(cta.ttffMs, 500);
  assert.equal(logo.dwellPct, 0);
  assert.equal(logo.ttffMs, null);
  assert.equal(timeToFirstFixationMs(fix), 0);
  assert.equal(timeToFirstFixationMs(fix, zones[0]), 500);
});

test("mapa de calor de mirada: el pico cae en la fijación más larga", () => {
  const fix = computeFixations(syntheticGaze());
  const map = gazeHeatmap(fix, 100, 100);
  let best = 0;
  let bestIdx = 0;
  for (let i = 0; i < map.length; i++) {
    if (map[i] > best) {
      best = map[i];
      bestIdx = i;
    }
  }
  const bx = (bestIdx % 100) / 100;
  const by = Math.floor(bestIdx / 100) / 100;
  assert.ok(Math.abs(bx - 0.7) < 0.06 && Math.abs(by - 0.6) < 0.06, `pico en (${bx}, ${by})`);
  assert.ok(best <= 1.0001, "mapa normalizado");
});

test("sesiones combinadas v2: el mapa suma participantes y el dwell se agrega", () => {
  const fix = computeFixations(syntheticGaze());
  const s1 = sessionFromFixations({
    id: "a",
    createdAt: 1,
    stimulusLabel: "imagen",
    durationMs: 1250,
    fixations: fix,
    validationErrorPct: 4.2,
  });
  const s2 = sessionFromFixations({
    id: "b",
    createdAt: 2,
    stimulusLabel: "imagen",
    durationMs: 1250,
    fixations: [{ x: 0.7, y: 0.6, startMs: 100, durationMs: 600 }],
    validationErrorPct: null,
  });
  assert.ok(!("samples" in s1) && !("fixations" in s1), "v2 no guarda trayectorias crudas");
  const map = combinedHeatmap([s1, s2], 80, 80);
  assert.ok(Math.max(...map) > 0.9, "mapa combinado con pico normalizado");
  const dwell = combinedDwellByZone([s1, s2], [
    { kind: "cta", rect: { x: 0.6, y: 0.5, w: 0.25, h: 0.25 } },
  ]);
  assert.equal(dwell[0].fixationCount, 2, "una fijación CTA por sesión");
  assert.ok(dwell[0].dwellMs >= 1100, `dwell combinado ${dwell[0].dwellMs} ms`);
});

test("v1.1: validación de 5 puntos independiente y umbral ≤8%", () => {
  assert.equal(VALIDATION_POINTS.length, 5);
  for (const v of VALIDATION_POINTS) {
    const clash = CALIBRATION_POINTS.some(
      (c) => Math.abs(c.x - v.x) < 1e-9 && Math.abs(c.y - v.y) < 1e-9 && v.x !== 0.5,
    );
    assert.ok(!clash, `punto de validación (${v.x},${v.y}) no debe repetir calibración`);
  }
  assert.equal(validationQuality(3.5), "buena");
  assert.equal(validationQuality(8), "buena");
  assert.equal(validationQuality(8.1), "baja");
  assert.equal(validationQuality(15), "baja");
  // El error medido ensancha el mapa: con error alto hay más masa
  // lejos del centro de la fijación que con error 0.
  const fix = [{ x: 0.5, y: 0.5, startMs: 0, durationMs: 600 }];
  const sharp = gazeHeatmap(fix, 100, 100, 0);
  const blurred = gazeHeatmap(fix, 100, 100, 16);
  const ring = (m: Float32Array) => m[50 * 100 + 62];
  assert.ok(ring(blurred) > ring(sharp), "mayor error de validación = mapa más difuso");
});

test("v1.1: agregación por celdas, migración v1→v2 y hit ratio", () => {
  const cells = aggregateFixations([
    { x: 0.7, y: 0.6, startMs: 0, durationMs: 300 },
    { x: 0.72, y: 0.61, startMs: 400, durationMs: 200 },
    { x: 0.1, y: 0.1, startMs: 700, durationMs: 150 },
  ]);
  assert.equal(cells.length, 2, "dos fijaciones cercanas comparten celda");
  const hot = cells.find((c) => c.count === 2)!;
  assert.equal(hot.dwellMs, 500);

  const v1 = {
    id: "vieja",
    createdAt: 5,
    stimulusLabel: "imagen",
    durationMs: 1000,
    samples: syntheticGaze(),
    fixations: computeFixations(syntheticGaze()),
  };
  const migrated = migrateSession(v1);
  assert.ok(migrated, "la sesión v1 migra");
  assert.ok(migrated!.cells.length > 0 && !("samples" in migrated!));
  assert.equal(migrateSession({ id: 42 }), null);
  assert.equal(migrateSession(null), null);

  const sHit = sessionFromFixations({
    id: "hit",
    createdAt: 1,
    stimulusLabel: "imagen",
    durationMs: 1000,
    fixations: [{ x: 0.7, y: 0.6, startMs: 0, durationMs: 400 }],
    validationErrorPct: 3,
  });
  const sMiss = sessionFromFixations({
    id: "miss",
    createdAt: 2,
    stimulusLabel: "imagen",
    durationMs: 1000,
    fixations: [{ x: 0.15, y: 0.15, startMs: 0, durationMs: 400 }],
    validationErrorPct: 3,
  });
  const hit = hitRatioByZone([sHit, sMiss], [
    { kind: "cta", rect: { x: 0.6, y: 0.5, w: 0.25, h: 0.25 } },
  ]);
  assert.equal(hit[0].sessionsWithHit, 1);
  assert.equal(hit[0].hitRatioPct, 50);
});

test("rasgos de iris: landmarks sintéticos dan ratios y pose coherentes", () => {
  const lm: FaceLandmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  // Ojo izquierdo: esquinas x 0.30→0.40, párpados y 0.40→0.46, iris en (0.36, 0.43).
  lm[33] = { x: 0.3, y: 0.43 };
  lm[133] = { x: 0.4, y: 0.43 };
  lm[159] = { x: 0.35, y: 0.4 };
  lm[145] = { x: 0.35, y: 0.46 };
  lm[468] = { x: 0.36, y: 0.43 };
  // Ojo derecho: esquinas x 0.60→0.70, iris en (0.66, 0.43).
  lm[263] = { x: 0.7, y: 0.43 };
  lm[362] = { x: 0.6, y: 0.43 };
  lm[386] = { x: 0.65, y: 0.4 };
  lm[374] = { x: 0.65, y: 0.46 };
  lm[473] = { x: 0.66, y: 0.43 };
  lm[1] = { x: 0.51, y: 0.55 }; // nariz casi centrada
  const f = extractIrisFeatures(lm);
  assert.ok(f, "debe extraer rasgos");
  assert.ok(Math.abs(f[0] - 0.6) < 0.05, `u=${f[0]} debería rondar 0.6`);
  assert.ok(Math.abs(f[1] - 0.5) < 0.05, `v=${f[1]} debería rondar 0.5`);
  assert.ok(Math.abs(f[2]) < 0.1, `yaw=${f[2]} debería ser ~0`);
  assert.equal(extractIrisFeatures(lm.slice(0, 100)), null, "sin iris no hay rasgos");
});
