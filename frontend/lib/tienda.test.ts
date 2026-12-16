// Tests de lib/tienda.ts (Tienda 2026-12-03). Se corre con el runner de
// Node: `npm test` en frontend (Node 24, sin dependencias: TS erasable).
import test from "node:test";
import assert from "node:assert/strict";
import { TIENDA_DIPLOMADO_SLUG, TIENDA_SEED_CATEGORIES, slugifyTienda, tiendaExternalKind, tiendaProductoContactoHref } from "./tienda";

test("slugifyTienda: nombre con acentos y espacios → slug limpio", () => {
  assert.equal(slugifyTienda("Manual de IA para Emprendedores"), "manual-de-ia-para-emprendedores");
  assert.equal(slugifyTienda("  Pack Creador — ¡Completo!  "), "pack-creador-completo");
  assert.equal(slugifyTienda("Camisetas / Gorras"), "camisetas-gorras");
  assert.equal(slugifyTienda(""), "");
});

test("tiendaExternalKind: Hotmart y Square por dominio, resto genérico", () => {
  assert.equal(tiendaExternalKind("https://go.hotmart.com/B107872670I"), "hotmart");
  assert.equal(tiendaExternalKind("https://hotmart.com/es-es/club/"), "hotmart");
  assert.equal(tiendaExternalKind("https://square.link/u/ewarbJoj"), "square");
  assert.equal(tiendaExternalKind("https://example.com/pago"), "generic");
  assert.equal(tiendaExternalKind(null), null);
  assert.equal(tiendaExternalKind(""), null);
  assert.equal(tiendaExternalKind("no-es-una-url"), null);
});

test("tiendaProductoContactoHref: CTA Comprar → /contacto?producto=<slug>", () => {
  assert.equal(tiendaProductoContactoHref("manual-de-ia"), "/contacto?producto=manual-de-ia");
});

test("TIENDA_SEED_CATEGORIES: las 3 categorías del contrato", () => {
  assert.deepEqual([...TIENDA_SEED_CATEGORIES], ["Guías digitales", "Academia", "Servicios"]);
});

test("Diplomado: slug de Tienda y checkout Square clasificado", () => {
  assert.equal(TIENDA_DIPLOMADO_SLUG, "diplomado-inteligencia-artificial");
  assert.equal(tiendaExternalKind("https://square.link/u/ij3U3liY"), "square");
});
