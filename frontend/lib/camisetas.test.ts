import { test } from "node:test";
import assert from "node:assert/strict";
import { fotoCredito, preventa, talonario } from "./camisetas";

// Cifras del reel verificado (ejemplo): $25 / costo $8 / credito $10.
test("foto=credito: cuenta del reel sin fee", () => {
  const r = fotoCredito({ precio: 25, costo: 8, credito: 10, feePct: 0 });
  assert.equal(r.margenSinFoto, 17);
  assert.equal(r.segundaClientePone, 15);
  // Dos ventas: 25 + 15 - 16 = 24 total, 12 por camiseta.
  assert.equal(r.margenConFoto, 24);
  assert.equal(r.costoMaximo, 20);
});

test("foto=credito: el fee de pago baja el margen", () => {
  const r = fotoCredito({ precio: 25, costo: 8, credito: 10, feePct: 3 });
  assert.equal(r.fee, 0.75);
  assert.equal(r.margenSinFoto, 16.25);
  assert.equal(r.margenConFoto, 22.8);
});

test("foto=credito: costo alto puede dar margen negativo (honesto)", () => {
  const r = fotoCredito({ precio: 25, costo: 15, credito: 10, feePct: 3 });
  assert.ok(r.margenConFoto < 12);
  assert.ok(r.costoMaximo < 20);
});

test("preventa 50 numeradas: cuenta del reel", () => {
  const r = preventa({ precio: 30, costo: 8, meta: 50, feePct: 0 });
  assert.equal(r.entra, 1500);
  assert.equal(r.fabricar, 400);
  assert.equal(r.queda, 1100);
});

test("preventa: fees incluidos y meta entera", () => {
  const r = preventa({ precio: 30, costo: 8, meta: 50.9, feePct: 3 });
  assert.equal(r.fees, 45);
  assert.equal(r.queda, 1055);
});

test("talonario: margen $10 del reel sin fee", () => {
  const r = talonario({ precio: 25, costo: 8, vale: 10, pagoNegocio: 3, vales: 20, feePct: 0 });
  assert.equal(r.clientePone, 15);
  assert.equal(r.margenPorCamiseta, 10);
  assert.equal(r.talonarioNegocioPaga, 60);
  assert.equal(r.margenTalonarioCompleto, 200);
});

test("entradas invalidas no rompen: ceros", () => {
  const r = fotoCredito({ precio: NaN, costo: -5, credito: 10, feePct: 3 });
  assert.equal(r.margenSinFoto, 0);
  const p = preventa({ precio: 30, costo: 8, meta: 0, feePct: 3 });
  assert.equal(p.entra, 0);
});
