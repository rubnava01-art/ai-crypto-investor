import { test } from "node:test";
import assert from "node:assert/strict";
import { HERRAMIENTAS } from "./herramientas";
import { CLIENTES_REALES, OBJETIVOS, TOOL_META } from "./portfolioGrid";

test("portfolio grid: las 39 herramientas tienen objetivo y minutos", () => {
  assert.equal(HERRAMIENTAS.length, 39);
  for (const tool of HERRAMIENTAS) {
    const meta = TOOL_META[tool.id];
    assert.ok(meta, `falta meta para ${tool.id}`);
    assert.ok(OBJETIVOS.includes(meta.objetivo), `${tool.id}: objetivo inválido`);
    assert.ok(meta.minutos >= 1 && meta.minutos <= 15, `${tool.id}: minutos fuera de rango`);
  }
});

test("portfolio grid: cada objetivo tiene al menos una herramienta", () => {
  for (const objetivo of OBJETIVOS) {
    assert.ok(HERRAMIENTAS.some((t) => TOOL_META[t.id].objetivo === objetivo), objetivo);
  }
});

test("muro de confianza: solo clientes reales nombrados", () => {
  assert.deepEqual([...CLIENTES_REALES], [
    "CV TOOLS",
    "TJ's Restaurant",
    "Sunset Beauty Salon",
    "Bill's Auto Upholstery",
  ]);
});
