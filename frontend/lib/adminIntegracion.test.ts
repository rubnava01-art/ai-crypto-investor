// Integración admin (2026-12-20): Herramientas entra al menú logueado
// (antes /herramientas no tenía clave de módulo y el admin no tenía
// camino de menú al Mapa de calor), sin tocar la lista de módulos de
// la landing pública. Se lee modules.tsx como texto porque el módulo
// lleva JSX y el runner de Node solo carga TS erasable.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const here = path.dirname(fileURLToPath(import.meta.url));
const modulesSrc = readFileSync(path.join(here, "modules.tsx"), "utf8");

test("el menú logueado incluye Herramientas con clave de módulo", () => {
  assert.ok(modulesSrc.includes('href: "/herramientas"'), "entrada /herramientas en MODULES");
  assert.ok(modulesSrc.includes('"/herramientas": "herramientas"'), "KEY_BY_HREF de herramientas");
  assert.ok(modulesSrc.includes('"/estudiar/diplomado"'), "familia Estudiar reconoce la página del Diplomado");
});

test("Herramientas no entra a la lista de módulos de la landing", () => {
  const linea = modulesSrc
    .split("\n")
    .find((l) => l.includes("LANDING_PRESENTATION_HREFS") && l.includes("="));
  assert.ok(linea && linea.includes('"/herramientas"'), "excluida de landingModuleKeys");
});

test("el conjunto mínimo de prueba incluye herramientas", () => {
  const bloque = modulesSrc.split("PRUEBA_MIN_KEYS")[1] ?? "";
  assert.ok(bloque.includes('"herramientas"'));
});

test("nav.herramientas existe en es y en", () => {
  assert.equal(dictEs.nav.herramientas.label, "Herramientas");
  assert.equal(dictEn.nav.herramientas.label, "Tools");
});

test("el catálogo sigue en 39 herramientas con el Mapa de calor y Asesoría de Deudas integrados", () => {
  assert.equal(HERRAMIENTAS.length, 39);
  const deudas = HERRAMIENTAS.find((h) => h.id === "asesoriaDeudas");
  assert.equal(deudas?.href, "/herramientas/asesoria-deudas");
  assert.equal(deudas?.free, true);
  const mapa = HERRAMIENTAS.find((h) => h.id === "mapaCalor");
  assert.equal(mapa?.href, "/herramientas/mapa-calor-publicitario");
  assert.equal(mapa?.free, true);
});
