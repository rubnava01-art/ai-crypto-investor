import test from "node:test";
import assert from "node:assert/strict";
import { matchesEmailLogSearch } from "./correosSearch";
import type { EmailLog } from "./api/types";

const correo: EmailLog = {
  id: 7,
  contact_id: 3,
  contact_name: "María López",
  contact_email: "maria@example.com",
  template_name: "Bienvenida",
  subject: "Tu cotización de camisetas",
  body: "Hola María, el precio incluye la entrega el viernes.",
  status: "enviado",
  created_at: "2026-12-20T10:00:00Z",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null);
const labels = { statusLabel: "Enviado", fmtDate };

test("sigue coincidiendo por asunto, destinatario y plantilla", () => {
  assert.equal(matchesEmailLogSearch(correo, "cotización", labels), true);
  assert.equal(matchesEmailLogSearch(correo, "maria@example.com", labels), true);
  assert.equal(matchesEmailLogSearch(correo, "bienvenida", labels), true);
});

test("coincide por estado: etiqueta localizada y valor del API", () => {
  assert.equal(matchesEmailLogSearch(correo, "enviado", labels), true);
  const preparado = { ...correo, status: "preparado" as const };
  assert.equal(
    matchesEmailLogSearch(preparado, "preparado", { statusLabel: "Preparado", fmtDate }),
    true,
  );
});

test("coincide por una palabra del cuerpo", () => {
  assert.equal(matchesEmailLogSearch(correo, "entrega el viernes", labels), true);
});

test("coincide por fecha ISO y formateada", () => {
  assert.equal(matchesEmailLogSearch(correo, "2026-12", labels), true);
  assert.equal(matchesEmailLogSearch(correo, "20 dic 2026", labels), true);
});

test("sin fecha no rompe y lo que no coincide no coincide", () => {
  const sinFecha = { ...correo, created_at: null };
  assert.equal(matchesEmailLogSearch(sinFecha, "cotización", labels), true);
  assert.equal(matchesEmailLogSearch(correo, "factura pagada", labels), false);
  assert.equal(matchesEmailLogSearch(correo, "", labels), true);
});
