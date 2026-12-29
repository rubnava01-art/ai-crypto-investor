import test from "node:test";
import assert from "node:assert/strict";
import { matchesEmpleadoSearch } from "./talentoSearch";
import type { Empleado } from "./api/empresa";

const empleado: Empleado = {
  id: 3,
  nombre: "Ana Torres",
  puesto: "Ventas",
  contacto: "ana@example.com",
  fecha_ingreso: "2026-12-20",
  estado: "activo",
  notas: "Turno de mañana",
};

const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : null);

test("sigue coincidiendo por nombre, puesto, contacto, notas y estado", () => {
  assert.equal(matchesEmpleadoSearch(empleado, "ana torres", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "ventas", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "mañana", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "activo", "Activo", fmtDate), true);
});

test("coincide por fecha de ingreso ISO, también por mes", () => {
  assert.equal(matchesEmpleadoSearch(empleado, "2026-12-20", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "2026-12", "Activo", fmtDate), true);
});

test("coincide por fecha de ingreso formateada", () => {
  assert.equal(matchesEmpleadoSearch(empleado, "20 dic 2026", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "dic 2026", "Activo", fmtDate), true);
});

test("sin fecha de ingreso no rompe y lo que no coincide no coincide", () => {
  const sinFecha = { ...empleado, fecha_ingreso: null };
  assert.equal(matchesEmpleadoSearch(sinFecha, "ana", "Activo", fmtDate), true);
  assert.equal(matchesEmpleadoSearch(empleado, "planilla pagada", "Activo", fmtDate), false);
  assert.equal(matchesEmpleadoSearch(empleado, "", "Activo", fmtDate), true);
});
