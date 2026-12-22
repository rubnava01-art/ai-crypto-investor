// Salto de diseño A (2026-12-21): premium oscuro editorial marino/dorado.
// Fija tokens AA, slots Canva y cableado en las superficies clave sin
// tocar texto (home 239 palabras y conteo 39 los fijan sus tests).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contrastRatio } from "./contrast";

const readSrc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("tokens premium: dorado y texto llegan a AA sobre marino", () => {
  for (const bg of ["#0a1628", "#0e2a4a"]) {
    assert.ok(contrastRatio("#e3c565", bg) >= 4.5, `dorado suave sobre ${bg}`);
    assert.ok(contrastRatio("#c9a227", bg) >= 4.5, `dorado sobre ${bg}`);
    assert.ok(contrastRatio("#f8fafc", bg) >= 4.5, `titular sobre ${bg}`);
    assert.ok(contrastRatio("#94a3b8", bg) >= 4.5, `muted sobre ${bg}`);
  }
  assert.ok(contrastRatio("#ffffff", "#2563eb") >= 4.5, "CTA azul primario");
});

test("sistema premium en globals.css con slots Canva y clamp", () => {
  const css = readSrc("app/globals.css");
  for (const needle of [
    "--premium-navy: #0a1628",
    "--premium-navy-2: #0e2a4a",
    "--premium-gold: #c9a227",
    "--premium-gold-soft: #e3c565",
    ".premium-hero",
    ".premium-hero-title",
    "clamp(2.55rem, 10.5vw, 4.3rem)",
    ".premium-card",
    ".premium-page-head",
    "--premium-banner-image",
    ".premium-badge-gold",
    ".premium-cta",
    ".premium-stats",
    ".premium-ficha",
    ".premium-diplomado",
  ]) {
    assert.ok(css.includes(needle), needle);
  }
});

test("superficies clave adoptan el sistema y dejan slot Canva", () => {
  const wiring: Array<[string, string[]]> = [
    ["components/Hero.tsx", ["premium-hero", "premium-hero-title", 'data-canva-slot="hero"']],
    ["components/Landing.tsx", ["premium-card"]],
    ["components/TrustStrip.tsx", ["premium-stats"]],
    ["components/TiendaStorefront.tsx", ["premium-page-head", 'data-canva-slot="tienda-banner"']],
    ["components/TiendaCard.tsx", ["premium-card"]],
    ["components/HerramientasSection.tsx", ["premium-page-head", "premium-badge-gold"]],
    ["app/herramientas/empresa-usa/page.tsx", ["premium-page-head", "premium-scope"]],
    ["app/herramientas/grants-usa/page.tsx", ["premium-page-head", "premium-scope"]],
    ["app/herramientas/asesoria-deudas/page.tsx", ["premium-page-head", "premium-scope"]],
    ["app/tienda/[slug]/page.tsx", ["premium-ficha"]],
    ["app/estudiar/diplomado/page.tsx", ["premium-diplomado"]],
  ];
  for (const [file, needles] of wiring) {
    const src = readSrc(file);
    for (const needle of needles) assert.ok(src.includes(needle), `${file}: ${needle}`);
  }
});
