import assert from "node:assert/strict";
import test from "node:test";
import { matchesCatalogQuery, normalizeCatalogText } from "./catalogSearch";

test("catalogSearch: normaliza acentos y mayúsculas", () => {
  assert.equal(normalizeCatalogText("Reseñas GOOGLE"), "resenas google");
});

test("catalogSearch: palabras sueltas en cualquier orden", () => {
  assert.equal(matchesCatalogQuery("Estrategia de camisetas: margen y precio", "margen camisetas"), true);
  assert.equal(matchesCatalogQuery("Estrategia de camisetas", "margen inventario"), false);
});

test("catalogSearch: sinónimos ES/EN encuentran la ruta", () => {
  assert.equal(matchesCatalogQuery("Llamadas perdidas y reseñas Google", "reviews calls"), true);
  assert.equal(matchesCatalogQuery("Estrategia de camisetas", "shirt"), true);
  assert.equal(matchesCatalogQuery("Empresa USA y LLC", "business"), true);
});

test("catalogSearch: consulta vacía no filtra", () => {
  assert.equal(matchesCatalogQuery("cualquier tarjeta", "  "), true);
});
