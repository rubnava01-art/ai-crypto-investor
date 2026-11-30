// Tests del módulo Envíos (lib/envios.ts, Fase 2 Nivel 1, 2026-11-25).
// Se corre con el runner de Node: `npm test` en frontend (Node 24, sin
// dependencias: envios.ts es un módulo TS erasable).
// Las cifras esperadas son las del informe de investigación (foto
// 25-11-2026) con tipo de cambio de ejemplo fijo 17,00 MXN/USD.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ENVIOS_FX_EJEMPLO,
  avanzarSeguimiento,
  calcularRutas,
  crearSeguimientoEjemplo,
  estadoActual,
  mejorRuta,
  montoValido,
} from "./envios";

test("tipo de cambio de ejemplo fijo: 17,00 MXN/USD", () => {
  assert.equal(ENVIOS_FX_EJEMPLO, 17.0);
});

test("US$1.000 por banco: Wise US$12,07 → 16.794,81 MXN", () => {
  const rutas = calcularRutas(1000, "banco", "otro");
  const wise = rutas.find((r) => r.id === "wise");
  assert.ok(wise?.disponible);
  assert.equal(wise?.comisionEjemploUsd, 12.07);
  assert.equal(wise?.recibeMxn, 16794.81);
});

test("US$1.000 por banco: Remitly US$1,99 → 16.966,17 MXN (la que más entrega)", () => {
  const rutas = calcularRutas(1000, "banco", "otro");
  const remitly = rutas.find((r) => r.id === "remitly");
  assert.ok(remitly?.disponible);
  assert.equal(remitly?.comisionEjemploUsd, 1.99);
  assert.equal(remitly?.recibeMxn, 16966.17);
  assert.equal(mejorRuta(rutas)?.id, "remitly");
});

test("US$1.000 por banco: USDC→Bitso→SPEI, coste 0,5–1 % → 16.830–16.915 MXN", () => {
  const rutas = calcularRutas(1000, "banco", "otro");
  const usdc = rutas.find((r) => r.id === "usdc-bitso");
  assert.ok(usdc?.disponible);
  assert.equal(usdc?.comisionEjemploUsd, null);
  assert.equal(usdc?.comisionMinEjemploUsd, 5);
  assert.equal(usdc?.comisionMaxEjemploUsd, 10);
  assert.equal(usdc?.recibeMinMxn, 16830);
  assert.equal(usdc?.recibeMaxMxn, 16915);
});

test("efectivo: Wise y USDC no disponibles; Remitly US$3,99 → 16.932,17 MXN", () => {
  const rutas = calcularRutas(1000, "efectivo", "otro");
  const wise = rutas.find((r) => r.id === "wise");
  const usdc = rutas.find((r) => r.id === "usdc-bitso");
  const remitly = rutas.find((r) => r.id === "remitly");
  assert.equal(wise?.disponible, false);
  assert.equal(wise?.motivoNoDisponible, "sin-efectivo");
  assert.equal(usdc?.disponible, false);
  assert.equal(usdc?.motivoNoDisponible, "sin-efectivo-usdc");
  assert.ok(remitly?.disponible);
  assert.equal(remitly?.comisionEjemploUsd, 3.99);
  assert.equal(remitly?.recibeMxn, 16932.17);
  assert.equal(mejorRuta(rutas)?.id, "remitly");
});

test("banco: Wise no disponible para Banco Azteca, BanCoppel, Caja Popular, CI Banco, Intercam ni Vector", () => {
  for (const banco of ["banco-azteca", "bancoppel", "caja-popular", "ci-banco", "intercam", "vector"] as const) {
    const rutas = calcularRutas(1000, "banco", banco);
    const wise = rutas.find((r) => r.id === "wise");
    assert.equal(wise?.disponible, false);
    assert.equal(wise?.motivoNoDisponible, "banco-excluido");
    assert.equal(mejorRuta(rutas)?.id, "remitly");
  }
  const rutasOtro = calcularRutas(1000, "banco", "otro");
  assert.equal(rutasOtro.find((r) => r.id === "wise")?.disponible, true);
});

test("las disponibles van primero, ordenadas por MXN recibido", () => {
  const rutas = calcularRutas(1000, "efectivo", "otro");
  assert.deepEqual(
    rutas.map((r) => r.id),
    ["remitly", "wise", "usdc-bitso"],
  );
});

test("monto inválido: rechaza 0, negativos, NaN y más de US$10.000", () => {
  assert.equal(montoValido(0), false);
  assert.equal(montoValido(-50), false);
  assert.equal(montoValido(Number.NaN), false);
  assert.equal(montoValido(10001), false);
  assert.equal(montoValido(1), true);
  assert.equal(montoValido(10000), true);
  assert.throws(() => calcularRutas(0, "banco"), /fuera de la simulación/);
});

test("seguimiento simulado: creado → en proceso → entregado, y se queda", () => {
  const s0 = crearSeguimientoEjemplo({
    destinatario: "María de ejemplo",
    ruta: "remitly",
    metodoCobro: "banco",
    montoUsd: 1000,
    recibeMxn: 16966.17,
  });
  assert.equal(s0.folio, "ENV-EJEMPLO-0001");
  assert.equal(estadoActual(s0), "creado");
  const s1 = avanzarSeguimiento(s0);
  assert.equal(estadoActual(s1), "en-proceso");
  const s2 = avanzarSeguimiento(s1);
  assert.equal(estadoActual(s2), "entregado");
  const s3 = avanzarSeguimiento(s2);
  assert.equal(estadoActual(s3), "entregado");
  assert.equal(s3.destinatario, "María de ejemplo");
});
