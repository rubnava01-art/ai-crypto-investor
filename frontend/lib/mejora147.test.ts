import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("mejora147: conteo en vivo y limpiar filtros en Herramientas", () => {
  const src = readSrc("components/HerramientasSection.tsx");
  assert.match(src, /h\.resultsCount\.replace\("\{n\}"/);
  assert.match(src, /String\(HERRAMIENTAS\.length\)/);
  assert.match(src, /const clearFilters = \(\) => \{ setCategory\("todas"\); setObjetivo\("todos"\); setSoloGratis\(false\); setQuery\(""\)/);
  assert.match(src, /aria-live="polite"/);
});

test("mejora147: i18n ES/EN del conteo y limpiar", () => {
  assert.match(readSrc("lib/i18n/es-core.ts"), /"resultsCount": "\{n\} de \{total\} herramientas"/);
  assert.match(readSrc("lib/i18n/es-core.ts"), /"clearFilters": "Limpiar filtros"/);
  assert.match(readSrc("lib/i18n/en.ts"), /resultsCount: "\{n\} of \{total\} tools"/);
  assert.match(readSrc("lib/i18n/en.ts"), /clearFilters: "Clear filters"/);
});
