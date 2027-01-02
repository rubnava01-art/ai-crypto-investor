import test from "node:test";
import assert from "node:assert/strict";
import {
  matchesBusinessNoteSearch,
  matchesBusinessTaskSearch,
} from "./businessSearch";
import type { BusinessNote, BusinessTask } from "./api/types";

const note: BusinessNote = {
  id: 1,
  area: "ventas",
  title: "Precios de diciembre",
  body: "Revisar el margen con María",
  created_at: "2026-12-20T10:00:00Z",
  updated_at: "2026-12-21T10:00:00Z",
};
const task: BusinessTask = {
  id: 2,
  area: "ventas",
  title: "Llamar al proveedor",
  done: false,
  created_at: "2026-12-20T10:00:00Z",
  updated_at: null,
};
const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : "");

test("nota: coincide por título, texto y fechas ISO/formateadas", () => {
  assert.equal(matchesBusinessNoteSearch(note, "precios", fmtDate), true);
  assert.equal(matchesBusinessNoteSearch(note, "margen con maría", fmtDate), true);
  assert.equal(matchesBusinessNoteSearch(note, "2026-12", fmtDate), true);
  assert.equal(matchesBusinessNoteSearch(note, "dic 2026", fmtDate), true);
  assert.equal(matchesBusinessNoteSearch(note, "", fmtDate), true);
  assert.equal(matchesBusinessNoteSearch(note, "inventario", fmtDate), false);
});

test("tarea: coincide por título, estado localizado y fecha", () => {
  assert.equal(matchesBusinessTaskSearch(task, "proveedor", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(task, "pendiente", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(task, "pending", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(task, "dic 2026", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(task, "hecha", "Hecha", "Pendiente", fmtDate), false);
});

test("tarea hecha y sin fechas no rompe", () => {
  const done = { ...task, done: true, created_at: null };
  assert.equal(matchesBusinessTaskSearch(done, "hecha", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(done, "done", "Hecha", "Pendiente", fmtDate), true);
  assert.equal(matchesBusinessTaskSearch(done, "", "Hecha", "Pendiente", fmtDate), true);
});
