import test from "node:test";
import assert from "node:assert/strict";
import { matchesUsuariosSearch } from "./usuariosSearch";
import type { AdminUser } from "./api/types";

const user: AdminUser = {
  id: 7,
  username: "maria01",
  role: "prueba",
  is_admin: false,
  is_super_admin: false,
  status: "pending",
  requested_plan: "total",
  created_at: "2026-12-20T10:00:00Z",
  email: "maria@example.com",
  display_name: "María López",
};

const labels = { planLabel: "Negocio Total", roleLabel: "Prueba", pendingLabel: "Pendiente" };
const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)} dic 2026` : "");

test("sigue coincidiendo por usuario, correo, nombre, rol y estado", () => {
  assert.equal(matchesUsuariosSearch(user, "maria01", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "maria@example", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "maría lópez", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "prueba", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "pendiente", labels, fmtDate), true);
});

test("coincide por plan: clave cruda y nombre localizado", () => {
  assert.equal(matchesUsuariosSearch(user, "total", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "negocio total", labels, fmtDate), true);
});

test("coincide por fecha de alta ISO y formateada; sin fecha no rompe", () => {
  assert.equal(matchesUsuariosSearch(user, "2026-12", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "dic 2026", labels, fmtDate), true);
  const sinFecha = { ...user, created_at: null };
  assert.equal(matchesUsuariosSearch(sinFecha, "maria01", labels, fmtDate), true);
  assert.equal(matchesUsuariosSearch(user, "administrador", labels, fmtDate), false);
  assert.equal(matchesUsuariosSearch(user, "", labels, fmtDate), true);
});
