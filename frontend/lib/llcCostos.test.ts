// Calculadora de costo de LLC por estado (Pack Empresa USA,
// 2026-12-20): tarifas oficiales verificadas, sin sumar como $0
// lo que no se verificó.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AGENTE_REGISTRADO_USD,
  ESTADOS_LLC,
  coberturaLlc,
  costoLlc,
  estadoLlc,
  type EstadoLlcDef,
} from "./llcCostos";

test("California: año 1 = $70 + $20 + $800 = $890; siguientes $800 + $10 promedio", () => {
  const ca = estadoLlc("CA");
  assert.ok(ca, "California debe estar en los datos verificados");
  assert.equal(ca.formacionUsd, 70);
  assert.equal(ca.reporteUsd, 20);
  assert.equal(ca.impuestoAnualMinimoUsd, 800);
  const r = costoLlc(ca, false);
  assert.equal(r.totalAnio1, 890);
  // Statement of Information bienal: $20/2 = $10 promedio + $800.
  assert.equal(r.totalAnioSiguiente, 810);
  assert.equal(r.parcial, false);
});

test("California con agente: suma $199 en ambos totales", () => {
  const ca = estadoLlc("CA");
  assert.ok(ca);
  const r = costoLlc(ca, true);
  assert.equal(r.totalAnio1, 890 + AGENTE_REGISTRADO_USD);
  assert.equal(r.totalAnioSiguiente, 810 + AGENTE_REGISTRADO_USD);
});

test("estado sin reporte el primer año: año 1 solo formación + impuesto", () => {
  const sintetico: EstadoLlcDef = {
    codigo: "XX",
    nombre: "Sintético",
    formacionUsd: 100,
    reporteNombre: "Annual Report",
    reporteUsd: 50,
    reporteFrecuencia: "anual",
    impuestoAnualMinimoUsd: 0,
    impuestoNombre: "",
    reportePrimerAnio: false,
    fuenteFormacion: "https://example.gov",
    fuenteReporte: "https://example.gov",
    notaPrimerAnio: "",
  };
  const r = costoLlc(sintetico, false);
  assert.equal(r.reporteAnio1Usd, 0);
  assert.equal(r.totalAnio1, 100);
  assert.equal(r.totalAnioSiguiente, 50);
});

test("sin verificar no se suma como cero: total parcial marcado", () => {
  const sintetico: EstadoLlcDef = {
    codigo: "YY",
    nombre: "Sin verificar",
    formacionUsd: null,
    reporteNombre: "Annual Report",
    reporteUsd: null,
    reporteFrecuencia: "anual",
    impuestoAnualMinimoUsd: null,
    impuestoNombre: "",
    reportePrimerAnio: false,
    fuenteFormacion: "https://example.gov",
    fuenteReporte: "https://example.gov",
    notaPrimerAnio: "",
  };
  const r = costoLlc(sintetico, false);
  assert.equal(r.totalAnio1, null);
  assert.equal(r.totalAnioSiguiente, null);
  assert.equal(r.parcial, true);
});

test("datos: 51 jurisdicciones, códigos únicos, fuentes https", () => {
  assert.equal(ESTADOS_LLC.length, 51);
  assert.equal(new Set(ESTADOS_LLC.map((e) => e.codigo)).size, 51);
  for (const est of ESTADOS_LLC) {
    assert.ok(est.fuenteFormacion.startsWith("https://"), `${est.codigo}: fuente no https`);
    if (est.formacionUsd !== null) {
      assert.ok(est.formacionUsd > 0, `${est.codigo}: formación debe ser > 0`);
    }
  }
  const cobertura = coberturaLlc();
  assert.equal(cobertura.total, 51);
  assert.ok(cobertura.verificados >= 40, `cobertura verificada baja: ${cobertura.verificados}`);
});
