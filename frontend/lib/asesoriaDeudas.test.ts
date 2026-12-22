// Tests de Asesoría de Deudas (2026-12-21): matemática con números
// conocidos, semáforo tras vivienda, ejemplo genérico precargado,
// i18n ES/EN y cableado (catálogo 39, ruta, PDF con sesión).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  EJEMPLO_DEUDAS,
  EJEMPLO_EXTRA,
  EJEMPLO_INGRESO,
  EJEMPLO_VIVIENDA,
  GUIA_DEUDAS,
  resumenDeudas,
  semaforoDeudas,
  simularEscenario,
  simularTresEscenarios,
  type DeudaInput,
} from "./asesoriaDeudas";
import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");
const DESDE = new Date(2026, 11, 21);

test("ejemplo genérico: $41,000 (6 tarjetas $37,000 + préstamo $4,000), ingreso $2,167, vivienda $500", () => {
  const r = resumenDeudas(EJEMPLO_DEUDAS, EJEMPLO_INGRESO, EJEMPLO_VIVIENDA);
  assert.equal(EJEMPLO_DEUDAS.length, 7);
  assert.equal(r.totalDeuda, 41000);
  assert.equal(
    EJEMPLO_DEUDAS.slice(0, 6).reduce((s, d) => s + d.saldo, 0),
    37000,
  );
  const mastercard = EJEMPLO_DEUDAS.find((d) => d.nombre === "Mastercard");
  assert.equal(mastercard?.saldo, 10000);
  const prestamo = EJEMPLO_DEUDAS[6];
  assert.equal(prestamo.saldo, 4000);
  assert.equal(prestamo.pagoMinimo, 300);
  assert.equal(r.sumaMinimos, 1225);
  assert.equal(r.disponible, 1667);
  assert.equal(r.quedaTrasMinimos, 442);
  assert.equal(r.pctDisponible, 73.49);
  assert.equal(r.semaforo, "critico");
});

test("ejemplo con extra $100: mínimos 325 meses, avalancha 48, bola de nieve 49 (números conocidos)", () => {
  const esc = simularTresEscenarios(EJEMPLO_DEUDAS, EJEMPLO_EXTRA, DESDE);
  assert.equal(esc.minimos.meses, 325);
  assert.equal(esc.minimos.interesTotal, 77652.97);
  assert.equal(esc.avalancha.meses, 48);
  assert.equal(esc.avalancha.interesTotal, 21510.51);
  assert.equal(esc.bolaNieve.meses, 49);
  assert.equal(esc.bolaNieve.interesTotal, 23147.09);
  // La avalancha paga menos interés que la bola de nieve aquí.
  assert.ok(esc.avalancha.interesTotal < esc.bolaNieve.interesTotal);
  assert.equal(esc.avalancha.fechaLibre, "2030-12-01");
  // Orden de ataque avalancha: la APR mayor (Tarjeta 6, 29.99) cae
  // antes que la Mastercard (18.99), que es la última.
  const orden = esc.avalancha.ordenAtaque.map((o) => o.nombre);
  assert.ok(orden.indexOf("Tarjeta 6") < orden.indexOf("Mastercard"));
  assert.equal(orden[orden.length - 1], "Mastercard");
});

test("caso chico conocido: A $1,000@12% mín $50, B $500@24% mín $25, extra $100", () => {
  const deudas: DeudaInput[] = [
    { id: "a", nombre: "A", saldo: 1000, apr: 12, pagoMinimo: 50 },
    { id: "b", nombre: "B", saldo: 500, apr: 24, pagoMinimo: 25 },
  ];
  const esc = simularTresEscenarios(deudas, 100, DESDE);
  assert.equal(esc.minimos.meses, 26);
  assert.equal(esc.minimos.interesTotal, 266.28);
  assert.equal(esc.avalancha.meses, 10);
  assert.equal(esc.avalancha.interesTotal, 90.4);
  assert.equal(esc.bolaNieve.meses, 10);
  assert.deepEqual(
    esc.avalancha.ordenAtaque.map((o) => [o.nombre, o.mesLiquidacion]),
    [
      ["B", 5],
      ["A", 10],
    ],
  );
});

test("avalancha vs bola de nieve se distinguen: grande cara vs pequeña barata", () => {
  const deudas: DeudaInput[] = [
    { id: "g", nombre: "Grande cara", saldo: 3000, apr: 30, pagoMinimo: 75 },
    { id: "p", nombre: "Pequeña barata", saldo: 500, apr: 6, pagoMinimo: 25 },
  ];
  const avalancha = simularEscenario(deudas, 100, "avalancha", DESDE);
  const bola = simularEscenario(deudas, 100, "bolaNieve", DESDE);
  assert.equal(avalancha.meses, 23);
  assert.equal(avalancha.interesTotal, 994.14);
  assert.equal(bola.meses, 24);
  assert.equal(bola.interesTotal, 1117.06);
  // Bola de nieve liquida primero la pequeña (mes 5).
  assert.equal(bola.ordenAtaque[0].nombre, "Pequeña barata");
  assert.equal(bola.ordenAtaque[0].mesLiquidacion, 5);
});

test("sin APR: $1,200 a $100/mes termina en 12 meses sin interés", () => {
  const esc = simularEscenario(
    [{ id: "a", nombre: "A", saldo: 1200, apr: 0, pagoMinimo: 100 }],
    0,
    "minimos",
    DESDE,
  );
  assert.equal(esc.meses, 12);
  assert.equal(esc.interesTotal, 0);
});

test("mínimo que no cubre el interés: se marca que crece y no termina", () => {
  const deudas: DeudaInput[] = [
    { id: "x", nombre: "X", saldo: 7000, apr: 31.99, pagoMinimo: 175 },
  ];
  const esc = simularEscenario(deudas, 0, "minimos", DESDE);
  assert.deepEqual(esc.crecen, ["x"]);
  assert.equal(esc.meses, null);
  assert.equal(esc.fechaLibre, null);
});

test("semáforo: >30% riesgo, >50% crítico, bordes exactos incluidos", () => {
  assert.equal(semaforoDeudas(300, 1000), "saludable");
  assert.equal(semaforoDeudas(301, 1000), "riesgo");
  assert.equal(semaforoDeudas(500, 1000), "riesgo");
  assert.equal(semaforoDeudas(501, 1000), "critico");
  assert.equal(semaforoDeudas(100, 0), "critico");
  assert.equal(semaforoDeudas(0, 1000), "saludable");
  // La vivienda se resta antes del semáforo: ingreso 2167, vivienda
  // 500, mínimos 600 → 600/1667 = 36% riesgo (no 27.7% del ingreso).
  const r = resumenDeudas(
    [{ id: "a", nombre: "A", saldo: 1000, apr: 20, pagoMinimo: 600 }],
    2167,
    500,
  );
  assert.equal(r.semaforo, "riesgo");
  assert.equal(r.pctIngreso, 27.69);
});

test("i18n ES/EN: paridad completa de la sección y la guía", () => {
  const es = dictEs.asesoriaDeudas;
  const en = dictEn.asesoriaDeudas;
  assert.deepEqual(Object.keys(es).sort(), Object.keys(en).sort());
  for (const seccion of GUIA_DEUDAS) {
    for (const key of [seccion.titleKey, ...seccion.bodyKeys]) {
      assert.ok(es[key]?.trim(), `falta es asesoriaDeudas.${key}`);
      assert.ok(en[key]?.trim(), `falta en asesoriaDeudas.${key}`);
    }
  }
  // Honestidad visible en ambos idiomas.
  assert.ok(/no somos asesores financieros licenciados/i.test(es.descargo));
  assert.ok(/not licensed financial advisors/i.test(en.descargo));
  assert.ok(/NFCC/.test(es.descargo) && /NFCC/.test(en.descargo));
  assert.ok(/sin promesas|no prometen/i.test(es.descargo));
  assert.ok(/no promised|promise no/i.test(en.descargo));
  // Ejemplo genérico declarado, sin persona real.
  assert.ok(es.ejemploNota.includes("$41,000"));
  assert.ok(es.ejemploNota.includes("Mastercard"));
  assert.ok(es.ejemploNota.includes("$35,000"));
  assert.ok(/no entra en avalancha/i.test(es.ejemploNota));
  assert.ok(/ninguna persona real/i.test(es.ejemploNota));
});

test("cableado: catálogo 39, ruta pública, sitemap y PDF con sesión", () => {
  assert.equal(HERRAMIENTAS.length, 39);
  const tool = HERRAMIENTAS.find((h) => h.id === "asesoriaDeudas");
  assert.equal(tool?.href, "/herramientas/asesoria-deudas");
  assert.equal(tool?.free, true);
  assert.equal(tool?.featureKey, null);
  assert.ok(existsSync(path.join(FRONTEND, "app/herramientas/asesoria-deudas/page.tsx")));
  assert.ok(readSrc("app/sitemap.ts").includes("/herramientas/asesoria-deudas"));
  const panel = readSrc("components/AsesoriaDeudasPanel.tsx");
  assert.ok(panel.includes("downloadAsesoriaDeudasPdf"));
  assert.ok(panel.includes("utm_source=asesoria-deudas"));
  const api = readSrc("lib/api/asesoriaDeudas.ts");
  assert.ok(api.includes("/api/asesoria-deudas/plan.pdf"));
  assert.ok(api.includes("Authorization"));
  // Menú logueado (Herramientas) y Mapa del administrador derivan
  // del catálogo: la entrada nueva aparece sin tocar el menú.
  assert.ok(readSrc("lib/modules.tsx").includes('href: "/herramientas"'));
  assert.ok(readSrc("components/AdminMapaPanel.tsx").includes("HERRAMIENTAS.length"));
  assert.ok(readSrc("components/HerramientasSection.tsx").includes("asesoriaDeudas: h.asesoriaDeudasTitle"));
  assert.ok(readSrc("components/RecursosSection.tsx").includes("asesoriaDeudas: h.asesoriaDeudasTitle"));
});
