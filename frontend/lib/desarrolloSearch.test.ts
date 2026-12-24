import test from "node:test";
import assert from "node:assert/strict";
import { desarrolloSearchText, matchesDesarrolloSearch } from "./desarrolloSearch";
import type { DigitalProject } from "./api/types";

const proyecto: DigitalProject = {
  id: 3,
  contact_id: 9,
  contact_name: "TJ's Restaurant",
  title: "Menú digital con QR",
  stage: "diagnostico",
  notes: "Revisar carta y precios",
  tasks_count: 5,
  done_count: 2,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
};

const labels = {
  stageLabel: "Diagnóstico",
  fmtDate: (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null),
};

test("desarrolloSearch: título, empresa y notas siguen coincidiendo", () => {
  assert.ok(matchesDesarrolloSearch(proyecto, "menú", labels));
  assert.ok(matchesDesarrolloSearch(proyecto, "restaurant", labels));
  assert.ok(matchesDesarrolloSearch(proyecto, "carta", labels));
  assert.ok(matchesDesarrolloSearch(proyecto, "", labels));
  assert.ok(!matchesDesarrolloSearch(proyecto, "pantalón", labels));
});

test("desarrolloSearch: etapa por valor del API y por etiqueta localizada", () => {
  assert.ok(matchesDesarrolloSearch(proyecto, "diagnostico", labels));
  assert.ok(matchesDesarrolloSearch(proyecto, "diagnóstico", labels));
  assert.ok(!matchesDesarrolloSearch(proyecto, "entrega", labels));
});

test("desarrolloSearch: avance de tareas como en la tarjeta", () => {
  assert.ok(matchesDesarrolloSearch(proyecto, "2/5", labels));
  assert.ok(!matchesDesarrolloSearch(proyecto, "5/5", labels));
});

test("desarrolloSearch: fechas de alta y actualización por ISO y formateadas", () => {
  assert.ok(matchesDesarrolloSearch(proyecto, "2026-12-01", labels));
  assert.ok(matchesDesarrolloSearch(proyecto, "20 dic", labels));
});

test("desarrolloSearch: sin empresa ni fechas no rompe", () => {
  const pelado: DigitalProject = {
    ...proyecto,
    contact_id: null,
    contact_name: null,
    notes: "",
    created_at: null,
    updated_at: null,
  };
  assert.ok(matchesDesarrolloSearch(pelado, "menú", labels));
  assert.ok(!desarrolloSearchText(pelado, labels).includes("restaurant"));
});
