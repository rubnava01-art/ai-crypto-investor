import test from "node:test";
import assert from "node:assert/strict";
import { clasesSearchText, matchesClasesSearch } from "./clasesSearch";
import type { EduClass } from "./api/types";

const clase: EduClass = {
  id: 3,
  kind: "envivo",
  title: "Análisis técnico en vivo",
  description: "Soportes y resistencias con BTC",
  url: "https://zoom.us/j/123456",
  scheduled_at: "2026-12-22T01:00:00Z",
  duration_min: 60,
  created_at: "2026-11-30T10:00:00Z",
};

const labels = {
  fmtDateTime: (iso: string | null) =>
    iso === "2026-12-22T01:00:00Z" ? "21 dic 2026, 05:00 p.m." : iso ? "30 nov 2026, 02:00 a.m." : null,
};

test("clasesSearch: título, descripción y URL siguen coincidiendo", () => {
  assert.ok(matchesClasesSearch(clase, "análisis", labels));
  assert.ok(matchesClasesSearch(clase, "soportes", labels));
  assert.ok(matchesClasesSearch(clase, "zoom.us", labels));
  assert.ok(matchesClasesSearch(clase, "", labels));
  assert.ok(!matchesClasesSearch(clase, "pantalón", labels));
});

test("clasesSearch: fecha programada por ISO y por texto formateado", () => {
  assert.ok(matchesClasesSearch(clase, "2026-12", labels));
  assert.ok(matchesClasesSearch(clase, "21 dic", labels));
  assert.ok(matchesClasesSearch(clase, "dic", labels));
});

test("clasesSearch: duración cruda y como minutos de la fila", () => {
  assert.ok(matchesClasesSearch(clase, "60 min", labels));
  const text = clasesSearchText(clase, labels);
  assert.ok(text.split(" ").includes("60"));
});

test("clasesSearch: fecha de alta para grabadas sin fecha programada", () => {
  const grabada: EduClass = { ...clase, kind: "grabada", scheduled_at: null, duration_min: null };
  assert.ok(matchesClasesSearch(grabada, "2026-11", labels));
  assert.ok(matchesClasesSearch(grabada, "30 nov", labels));
  // Sin duración no aparece ningún "min" suelto en el texto.
  assert.ok(!clasesSearchText(grabada, labels).includes(" min"));
});

test("clasesSearch: sin fechas ni duración no rompe ni inventa texto", () => {
  const pelada: EduClass = { ...clase, scheduled_at: null, duration_min: null, created_at: null };
  assert.ok(matchesClasesSearch(pelada, "análisis", labels));
  assert.ok(!matchesClasesSearch(pelada, "2026", labels));
});
