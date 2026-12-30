import test from "node:test";
import assert from "node:assert/strict";
import { matchesCrmAsistenteSearch } from "./crmAsistenteSearch";
import type { CrmContact } from "./api/types";

const contacto: CrmContact = {
  id: 3,
  name: "María López",
  email: "maria@example.com",
  phone: "909-555-0100",
  source: "rivgoods",
  tags: ["camisetas", "mayoreo"],
  status: "cliente",
  notes: "Pidió cotización para su restaurante",
  created_at: "2026-12-20T10:00:00Z",
  updated_at: null,
};

const labels = { sourceLabel: "RIV Goods", statusLabel: "Cliente" };
const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : "");

test("sigue coincidiendo por nombre, correo y teléfono", () => {
  assert.equal(matchesCrmAsistenteSearch(contacto, "maría", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "maria@example", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "909-555", labels, fmtDate), true);
});

test("coincide por nota y etiqueta", () => {
  assert.equal(matchesCrmAsistenteSearch(contacto, "restaurante", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "mayoreo", labels, fmtDate), true);
});

test("coincide por origen y estado, valor del API y etiqueta", () => {
  assert.equal(matchesCrmAsistenteSearch(contacto, "rivgoods", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "riv goods", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "cliente", labels, fmtDate), true);
});

test("coincide por fecha de alta ISO y formateada; sin fecha no rompe", () => {
  assert.equal(matchesCrmAsistenteSearch(contacto, "2026-12", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "dic 2026", labels, fmtDate), true);
  const sinFecha = { ...contacto, created_at: null };
  assert.equal(matchesCrmAsistenteSearch(sinFecha, "maría", labels, fmtDate), true);
  assert.equal(matchesCrmAsistenteSearch(contacto, "factura pagada", labels, fmtDate), false);
  assert.equal(matchesCrmAsistenteSearch(contacto, "", labels, fmtDate), true);
});
