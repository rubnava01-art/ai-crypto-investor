// Tests de las herramientas nuevas 2026-12-11 (lib/herramientasNuevas.ts):
// aritmética exacta sobre números del usuario, validación honesta y
// ningún resultado inventado. Runner de Node: `npm test` en frontend.
import test from "node:test";
import assert from "node:assert/strict";
import {
  contarTexto,
  descuento,
  enlaceWhatsApp,
  precioVenta,
  puntoEquilibrio,
} from "./herramientasNuevas";

const cerca = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("precioVenta: costo 10 + envío 5, comisión 10 %, margen 50 %", () => {
  const r = precioVenta(10, 5, 10, 50);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  // base 15, ganancia 7.50, recibe 22.50, precio 22.50/0.9 = 25
  assert.ok(cerca(r.valor.precio, 25));
  assert.ok(cerca(r.valor.comision, 2.5));
  assert.ok(cerca(r.valor.ganancia, 7.5));
  assert.ok(cerca(r.valor.recibe, 22.5));
});

test("precioVenta: sin comisión ni margen devuelve el costo total", () => {
  const r = precioVenta(20, 0, 0, 0);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(cerca(r.valor.precio, 20));
  assert.ok(cerca(r.valor.ganancia, 0));
});

test("precioVenta: rechaza comisión ≥100, costo cero y negativos", () => {
  assert.deepEqual(precioVenta(10, 0, 100, 10), { ok: false, error: "comision" });
  assert.deepEqual(precioVenta(0, 0, 10, 10), { ok: false, error: "costoCero" });
  assert.deepEqual(precioVenta(-1, 0, 10, 10), { ok: false, error: "monto" });
  assert.deepEqual(precioVenta(10, 0, 10, -5), { ok: false, error: "margen" });
  assert.equal(precioVenta(Number.NaN, 0, 10, 10).ok, false);
});

test("puntoEquilibrio: fijos 1000, precio 25, variable 15 → 100 unidades", () => {
  const r = puntoEquilibrio(1000, 25, 15);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor.unidades, 100);
  assert.ok(cerca(r.valor.ingreso, 2500));
  assert.ok(cerca(r.valor.margenUnidad, 10));
});

test("puntoEquilibrio: redondea hacia arriba (no se vende media unidad)", () => {
  const r = puntoEquilibrio(1000, 30, 20); // margen 10 → 100 exactas
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor.unidades, 100);
  const r2 = puntoEquilibrio(1001, 30, 20);
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.valor.unidades, 101);
});

test("puntoEquilibrio: sin margen de contribución nunca equilibra", () => {
  assert.deepEqual(puntoEquilibrio(1000, 15, 15), { ok: false, error: "sinMargen" });
  assert.deepEqual(puntoEquilibrio(1000, 10, 15), { ok: false, error: "sinMargen" });
  assert.deepEqual(puntoEquilibrio(1000, 0, 0), { ok: false, error: "precio" });
});

test("descuento: 80 con 25 % y impuesto 10 %", () => {
  const r = descuento(80, 25, 10);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(cerca(r.valor.precioFinal, 60));
  assert.ok(cerca(r.valor.ahorro, 20));
  assert.ok(cerca(r.valor.impuesto, 6));
  assert.ok(cerca(r.valor.total, 66));
});

test("descuento: 100 % deja el precio en cero; >100 % se rechaza", () => {
  const r = descuento(50, 100, 0);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(cerca(r.valor.total, 0));
  assert.deepEqual(descuento(50, 101, 0), { ok: false, error: "descuento" });
  assert.deepEqual(descuento(-1, 10, 0), { ok: false, error: "monto" });
});

test("enlaceWhatsApp: limpia el número y codifica el mensaje", () => {
  const r = enlaceWhatsApp("+1 (954) 732-0000", "Hola, quiero info");
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor, "https://wa.me/19547320000?text=Hola%2C%20quiero%20info");
});

test("enlaceWhatsApp: sin mensaje no añade ?text=; número corto se rechaza", () => {
  const r = enlaceWhatsApp("5215512345678", "  ");
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor, "https://wa.me/5215512345678");
  assert.deepEqual(enlaceWhatsApp("12345", "hola"), { ok: false, error: "telefono" });
  assert.deepEqual(enlaceWhatsApp("", "hola"), { ok: false, error: "telefono" });
});

test("contarTexto: caracteres, palabras, hashtags y menciones únicos", () => {
  const c = contarTexto("Hola mundo #Ventas #ventas @tienda\nSegunda línea #2026");
  assert.equal(c.palabras, 8);
  assert.equal(c.lineas, 2);
  assert.deepEqual(c.hashtags, ["#ventas", "#2026"]);
  assert.deepEqual(c.menciones, ["@tienda"]);
  assert.equal(c.caracteres, Array.from("Hola mundo #Ventas #ventas @tienda\nSegunda línea #2026").length);
  assert.ok(c.sinEspacios < c.caracteres);
});

test("contarTexto: texto vacío cuenta cero, sin inventar", () => {
  const c = contarTexto("");
  assert.deepEqual(c, {
    caracteres: 0,
    sinEspacios: 0,
    palabras: 0,
    lineas: 0,
    hashtags: [],
    menciones: [],
  });
});
