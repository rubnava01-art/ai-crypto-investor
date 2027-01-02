import test from "node:test";
import assert from "node:assert/strict";
import { matchesRecomendacionesSearch } from "./recomendacionesSearch";
import type { Recommendation } from "./api/types";

const rec: Recommendation = {
  id: 5,
  title: "Curso de marketing",
  description: "Para negocios locales",
  url: "https://example.com/curso",
  category: "curso",
  created_at: "2026-12-20T10:00:00Z",
  updated_at: "2026-12-28T10:00:00Z",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : "");

test("sigue coincidiendo por título, descripción, enlace y categoría", () => {
  assert.equal(matchesRecomendacionesSearch(rec, "marketing", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "locales", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "example.com", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "curso", "Curso", fmtDate), true);
});

test("coincide por fecha de alta y actualización, ISO y formateada", () => {
  assert.equal(matchesRecomendacionesSearch(rec, "2026-12", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "dic 2026", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "2026-12-28", "Curso", fmtDate), true);
});

test("sin fechas no rompe; sin coincidencia devuelve false", () => {
  const sinFechas = { ...rec, created_at: null, updated_at: null };
  assert.equal(matchesRecomendacionesSearch(sinFechas, "marketing", "Curso", fmtDate), true);
  assert.equal(matchesRecomendacionesSearch(rec, "factura pagada", "Curso", fmtDate), false);
  assert.equal(matchesRecomendacionesSearch(rec, "", "Curso", fmtDate), true);
});
