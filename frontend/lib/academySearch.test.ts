import test from "node:test";
import assert from "node:assert/strict";
import { academySearchText, matchesAcademySearch } from "./academySearch";
import type { AcademyCourse } from "./api/types";

const curso: AcademyCourse = {
  id: 7,
  slug: "diplomado-ia",
  title: "Diplomado de Inteligencia Artificial",
  description: "Seis módulos con certificado de finalización",
  price_usd: "49.99",
  kind: "diplomado",
  buy_url: "https://example.com/comprar",
  delivery_note: "Acceso con el recibo",
  sort_order: 1,
  students_count: 0,
  downloads: [{ course_id: 7, title: "Temario", filename: "temario.pdf" }],
  has_access: true,
  access_via: "admin",
  created_at: "2026-12-14T10:00:00Z",
  updated_at: null,
};

const labels = {
  kindLabel: "Diplomado",
  freeLabel: "Gratis",
  fmtDate: (iso: string | null) => (iso ? "14 dic 2026" : null),
};

test("academySearch: título, descripción, slug y descargas siguen coincidiendo", () => {
  assert.ok(matchesAcademySearch(curso, "inteligencia", labels));
  assert.ok(matchesAcademySearch(curso, "certificado", labels));
  assert.ok(matchesAcademySearch(curso, "diplomado-ia", labels));
  assert.ok(matchesAcademySearch(curso, "temario.pdf", labels));
  assert.ok(matchesAcademySearch(curso, "", labels));
  assert.ok(!matchesAcademySearch(curso, "pantalón", labels));
});

test("academySearch: etiqueta localizada del tipo, no solo el valor del API", () => {
  const guia: AcademyCourse = { ...curso, kind: "guia", price_usd: "0" };
  const guiaLabels = { ...labels, kindLabel: "Guía" };
  assert.ok(matchesAcademySearch(guia, "guía", guiaLabels));
  assert.ok(matchesAcademySearch(guia, "guia", guiaLabels));
});

test("academySearch: precio crudo y como en la tarjeta", () => {
  assert.ok(matchesAcademySearch(curso, "49.99", labels));
  assert.ok(matchesAcademySearch(curso, "$49.99 usd", labels));
  assert.ok(!matchesAcademySearch(curso, "gratis", labels));
});

test("academySearch: gratis solo cuando el precio es 0", () => {
  const gratis: AcademyCourse = { ...curso, price_usd: "0.00" };
  assert.ok(matchesAcademySearch(gratis, "gratis", labels));
  assert.ok(!academySearchText(curso, labels).includes("gratis"));
});

test("academySearch: fecha de alta por ISO y por texto formateado", () => {
  assert.ok(matchesAcademySearch(curso, "2026-12", labels));
  assert.ok(matchesAcademySearch(curso, "14 dic", labels));
  const sinFecha: AcademyCourse = { ...curso, created_at: null };
  assert.ok(matchesAcademySearch(sinFecha, "diplomado", labels));
  assert.ok(!matchesAcademySearch(sinFecha, "2026", labels));
});
