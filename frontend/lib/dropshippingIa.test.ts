import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calcularDrop, textosDrop, comisionPasarela } from "./dropshippingIa";
import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = {
  producto: "Organizador", nicho: "hogar", mercado: "USA (EN/ES)",
  costoProveedor: 8, envioUnidad: 3, precioVenta: 29.99,
  envioDias: "", garantiaDias: 0,
};

test("métricas: costo 8+3, precio 29.99, comisión 2.9%+$0.30", () => {
  const r = calcularDrop(base);
  assert.ok(Math.abs(comisionPasarela(29.99) - 1.16971) < 0.001);
  assert.ok(Math.abs(r.contribucion - 17.82029) < 0.01);
  assert.ok(Math.abs(r.margenPct - 59.42) < 0.1);
  assert.equal(r.viabilidad, "optimo");
  assert.ok(Math.abs((r.roasEquilibrio ?? 0) - 1.683) < 0.01);
  assert.ok(Math.abs((r.multiplicador ?? 0) - 2.726) < 0.01);
  assert.equal(r.cpaMaximo, r.contribucion);
});

test("precio bajo: ajustar; bundles 15%/22% con contribución real", () => {
  const r = calcularDrop({ ...base, precioVenta: 12 });
  assert.equal(r.viabilidad, "ajustar");
  const ok = calcularDrop(base);
  assert.equal(ok.bundles.length, 3);
  assert.ok(Math.abs(ok.bundles[1].precioTotal - 50.983) < 0.01);
  assert.ok(Math.abs(ok.bundles[2].precioTotal - 70.1766) < 0.01);
  assert.ok(ok.bundles[2].contribucion > ok.bundles[0].contribucion);
});

test("sin envío/garantía confirmados, el copy pide confirmarlos (no inventa)", () => {
  const t = textosDrop("es", base);
  assert.ok(t.copy.bullets.some((b) => b.includes("[Confirma el tiempo de envío")));
  assert.ok(t.copy.bullets.some((b) => b.includes("[Confirma tu garantía")));
  assert.ok(!JSON.stringify(t).includes("2-5 días"));
  const confirmado = textosDrop("es", { ...base, envioDias: "3-6 días", garantiaDias: 30 });
  assert.ok(confirmado.copy.bullets.some((b) => b.includes("3-6 días")));
  assert.ok(confirmado.copy.bullets.some((b) => b.includes("30 días")));
  assert.equal(t.angles.length, 3);
  assert.equal(t.scripts.length, 3);
  assert.equal(t.prompts.length, 3);
});

test("cableado: catálogo 43, ruta pública, sitemap, enlace corto", () => {
  assert.equal(HERRAMIENTAS.length, 43);
  const tool = HERRAMIENTAS.find((t) => t.id === "dropshippingIa");
  assert.equal(tool?.href, "/herramientas/dropshipping-ia");
  assert.equal(tool?.free, true);
  assert.ok(existsSync(path.join(FRONTEND, "app/herramientas/dropshipping-ia/page.tsx")));
  const sitemap = readFileSync(path.join(FRONTEND, "app/sitemap.ts"), "utf8");
  assert.ok(sitemap.includes("/herramientas/dropshipping-ia"));
  assert.ok(sitemap.includes("/herramientas/llamadas-resenas"));
  const config = readFileSync(path.join(FRONTEND, "next.config.mjs"), "utf8");
  assert.ok(config.includes('source: "/dropshipping"'));
  assert.ok(dictEs.dropshippingIa.honestoDesc.includes("no con una IA en vivo"));
  assert.ok(dictEn.dropshippingIa.honestoDesc.includes("not a live AI"));
});
