import test from "node:test";
import assert from "node:assert/strict";
import { matchesRevelationSearch } from "./espacioSearch";
import type { Revelation } from "./api/types";

const nota: Revelation = {
  id: 7,
  title: "Idea para la tienda",
  text: "Probar el diplomado con un reel corto",
  created_at: "2026-12-20T10:00:00Z",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null);

test("sigue coincidiendo por título y texto", () => {
  assert.equal(matchesRevelationSearch(nota, "tienda", fmtDate), true);
  assert.equal(matchesRevelationSearch(nota, "reel corto", fmtDate), true);
});

test("coincide por fecha de alta ISO, también por mes", () => {
  assert.equal(matchesRevelationSearch(nota, "2026-12-20", fmtDate), true);
  assert.equal(matchesRevelationSearch(nota, "2026-12", fmtDate), true);
});

test("coincide por fecha formateada tal como se ve", () => {
  assert.equal(matchesRevelationSearch(nota, "20 dic 2026", fmtDate), true);
  assert.equal(matchesRevelationSearch(nota, "dic 2026", fmtDate), true);
});

test("sin fecha no rompe y lo que no coincide no coincide", () => {
  const sinFecha = { ...nota, created_at: null };
  assert.equal(matchesRevelationSearch(sinFecha, "tienda", fmtDate), true);
  assert.equal(matchesRevelationSearch(nota, "factura pagada", fmtDate), false);
  assert.equal(matchesRevelationSearch(nota, "", fmtDate), true);
});
