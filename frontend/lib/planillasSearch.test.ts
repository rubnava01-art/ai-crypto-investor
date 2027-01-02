import test from "node:test";
import assert from "node:assert/strict";
import { matchesPlanillaSearch, periodoSearchText } from "./planillasSearch";
import type { Planilla } from "./api/empresa";

const row: Planilla = {
  id: 3,
  periodo: "2026-12",
  empleado_id: 5,
  empleado_nombre: "María López",
  monto: 1500,
  estado: "pagado",
  notas: "Quincena",
};

test("sigue coincidiendo por periodo ISO, empleado, estado, monto y notas", () => {
  assert.equal(matchesPlanillaSearch(row, "2026-12", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "maría lópez", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "pagado", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "1500", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "quincena", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "", "Pagado", "es-MX"), true);
});

test("coincide por periodo formateado corto y largo en español", () => {
  assert.equal(matchesPlanillaSearch(row, "dic 2026", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "diciembre 2026", "Pagado", "es-MX"), true);
  assert.equal(matchesPlanillaSearch(row, "ene 2027", "Pagado", "es-MX"), false);
});

test("coincide por periodo formateado en inglés", () => {
  assert.equal(matchesPlanillaSearch(row, "dec 2026", "Paid", "en-US"), true);
  assert.equal(matchesPlanillaSearch(row, "december 2026", "Paid", "en-US"), true);
});

test("periodo no ISO o inválido no rompe la búsqueda", () => {
  assert.equal(periodoSearchText("quincena 1", "es-MX"), "");
  assert.equal(periodoSearchText("2026-13", "es-MX"), "");
  const rara = { ...row, periodo: "quincena 1" };
  assert.equal(matchesPlanillaSearch(rara, "quincena 1", "Pagado", "es-MX"), true);
});
