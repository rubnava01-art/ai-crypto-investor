import test from "node:test";
import assert from "node:assert/strict";
import { matchesComplianceSearch } from "./privacidadSearch";
import type { ComplianceItem } from "./api/types";

const tarea: ComplianceItem = {
  id: 4,
  title: "Banner de cookies",
  category: "cookies",
  description: "Aviso con opción de rechazar",
  status: "en_proceso",
  notes: "Texto en revisión",
  created_at: "2026-12-10T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null);
const labels = { categoryLabel: "Cookies", statusLabel: "En curso", fmtDate };

test("sigue coincidiendo por título, descripción y notas", () => {
  assert.equal(matchesComplianceSearch(tarea, "banner", labels), true);
  assert.equal(matchesComplianceSearch(tarea, "rechazar", labels), true);
  assert.equal(matchesComplianceSearch(tarea, "en revisión", labels), true);
});

test("coincide por categoría: valor del API y etiqueta localizada", () => {
  assert.equal(matchesComplianceSearch(tarea, "cookies", labels), true);
  const docs = { ...tarea, category: "documentos" as const };
  assert.equal(
    matchesComplianceSearch(docs, "documentos", { ...labels, categoryLabel: "Documentos" }),
    true,
  );
});

test("coincide por estado: etiqueta localizada y valor del API", () => {
  assert.equal(matchesComplianceSearch(tarea, "en curso", labels), true);
  assert.equal(matchesComplianceSearch(tarea, "en_proceso", labels), true);
});

test("coincide por fecha de alta y de actualización, ISO y formateada", () => {
  assert.equal(matchesComplianceSearch(tarea, "2026-12-10", labels), true);
  assert.equal(matchesComplianceSearch(tarea, "20 dic 2026", labels), true);
});

test("sin fechas no rompe y lo que no coincide no coincide", () => {
  const sinFechas = { ...tarea, created_at: null, updated_at: null };
  assert.equal(matchesComplianceSearch(sinFechas, "banner", labels), true);
  assert.equal(matchesComplianceSearch(tarea, "factura pagada", labels), false);
  assert.equal(matchesComplianceSearch(tarea, "", labels), true);
});
