import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularCamisetas } from "./estrategiaCamisetas";

test("camisetas: margen sano con comisión y equilibrio", () => {
  const r = calcularCamisetas({
    prenda: 6, impresion: 4, envio: 2, comisionPct: 10,
    precio: 25, costoFijo: 105, margenObjetivoPct: 40,
  });
  assert.equal(r.costoUnidad, 12);
  assert.equal(r.comisionUnidad, 2.5);
  assert.equal(r.gananciaUnidad, 10.5);
  assert.equal(r.margenPct, 42);
  assert.equal(r.unidadesEquilibrio, 10);
  assert.equal(r.precioRecomendado, 24);
  assert.equal(r.veredicto, "sano");
});

test("camisetas: precio bajo costo = pérdida, sin equilibrio", () => {
  const r = calcularCamisetas({
    prenda: 8, impresion: 5, envio: 3, comisionPct: 0,
    precio: 12, costoFijo: 100, margenObjetivoPct: 30,
  });
  assert.equal(r.veredicto, "perdida");
  assert.equal(r.unidadesEquilibrio, null);
});

test("camisetas: margen objetivo imposible tras comisión = null", () => {
  const r = calcularCamisetas({
    prenda: 5, impresion: 5, envio: 0, comisionPct: 50,
    precio: 30, costoFijo: 0, margenObjetivoPct: 60,
  });
  assert.equal(r.precioRecomendado, null);
  assert.equal(r.unidadesEquilibrio, 0);
});
