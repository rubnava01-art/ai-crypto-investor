// Pack Empresa USA (2026-12-20): la ruta de 7 pasos, las
// herramientas externas verificadas y la matemática de ahorro.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";
import {
  AHORRO_CA,
  HERRAMIENTAS_EXTERNAS,
  PASOS_EMPRESA_USA,
  ahorroTotal,
  progresoChecklist,
  siguientePaso,
} from "./empresaUsa";

test("la ruta tiene 7 pasos en orden, con ids únicos", () => {
  assert.equal(PASOS_EMPRESA_USA.length, 7);
  assert.deepEqual(
    PASOS_EMPRESA_USA.map((p) => p.id),
    ["nombre", "llc", "ein", "duns", "banco", "web", "venta"],
  );
  assert.equal(new Set(PASOS_EMPRESA_USA.map((p) => p.id)).size, 7);
});

test("cada paso tiene textos es/en y enlaces https oficiales o internos", () => {
  for (const paso of PASOS_EMPRESA_USA) {
    for (const dict of [dictEs, dictEn]) {
      for (const key of [paso.titleKey, paso.descKey, paso.accionKey, paso.tiempoKey]) {
        const texto = dict.empresaUsa[key];
        assert.ok(typeof texto === "string" && texto.trim() !== "", `${paso.id}: falta empresaUsa.${key}`);
      }
    }
    if (paso.oficialUrl !== null) {
      assert.ok(paso.oficialUrl.startsWith("https://"), `${paso.id}: enlace oficial no https`);
    }
    if (paso.growHref !== null) {
      assert.ok(paso.growHref.startsWith("/"), `${paso.id}: enlace GROW no interno`);
    }
  }
});

test("EIN y D-U-N-S cuestan $0 y la LLC depende del estado", () => {
  const por = (id: string) => PASOS_EMPRESA_USA.find((p) => p.id === id);
  assert.equal(por("ein")?.costoUsd, 0);
  assert.equal(por("duns")?.costoUsd, 0);
  assert.equal(por("llc")?.costoUsd, null);
});

test("herramientas externas: 12 verificadas, sin las falsas del reel", () => {
  assert.equal(HERRAMIENTAS_EXTERNAS.length, 12);
  const ids = HERRAMIENTAS_EXTERNAS.map((e) => e.id);
  assert.ok(!ids.includes("hypefury" as never));
  assert.ok(!ids.includes("copyai" as never));
  assert.ok(!ids.includes("rok" as never));
  for (const ext of HERRAMIENTAS_EXTERNAS) {
    assert.ok(ext.url.startsWith("https://"), `${ext.id}: url no https`);
    for (const dict of [dictEs, dictEn]) {
      for (const key of [ext.usoKey, ext.limiteKey, ext.pagoKey]) {
        const texto = dict.empresaUsa[key];
        assert.ok(typeof texto === "string" && texto.trim() !== "", `${ext.id}: falta empresaUsa.${key}`);
      }
    }
  }
});

test("ningún texto del pack promete crédito ni ganancias", () => {
  const prohibido = /250k|crédito garantizado|dinero seguro|ganarás|100\s?% gratis/i;
  for (const dict of [dictEs, dictEn]) {
    for (const [key, texto] of Object.entries(dict.empresaUsa)) {
      // La sección de crédito menciona el 250k para desmentirlo.
      if (key === "creditoDesc" || key === "pasoBancoDesc") continue;
      assert.ok(!prohibido.test(texto), `empresaUsa.${key}: promesa no permitida`);
    }
  }
});

test("matemática de ahorro: formación $298, con email $442", () => {
  const formacion = AHORRO_CA.filter((f) => f.id === "ein" || f.id === "llc");
  assert.equal(ahorroTotal(formacion), 298);
  const conEmail = AHORRO_CA.filter((f) => ["ein", "llc", "email"].includes(f.id));
  assert.equal(ahorroTotal(conEmail), 442);
  for (const fila of AHORRO_CA) {
    assert.ok(fila.pagoUsd > fila.packUsd, `${fila.id}: la ruta paga debe costar más`);
    for (const dict of [dictEs, dictEn]) {
      assert.ok(dict.empresaUsa[fila.conceptoKey]?.trim(), `${fila.id}: falta concepto`);
    }
  }
});

test("progreso y siguiente paso de la checklist", () => {
  assert.deepEqual(progresoChecklist(new Set()), { hechos: 0, total: 7, porcentaje: 0 });
  const parcial = progresoChecklist(new Set(["nombre", "llc", "ein"]));
  assert.equal(parcial.hechos, 3);
  assert.equal(parcial.porcentaje, 43);
  assert.equal(siguientePaso(new Set(["nombre", "llc"]))?.id, "ein");
  assert.equal(
    siguientePaso(new Set(PASOS_EMPRESA_USA.map((p) => p.id))),
    null,
  );
});
