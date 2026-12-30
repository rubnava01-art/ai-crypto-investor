import test from "node:test";
import assert from "node:assert/strict";
import { matchesPortalVinculoSearch } from "./portalVinculosSearch";
import type { AdminUser, PortalVinculo } from "./api/types";

const vinculo: PortalVinculo = {
  id: 5,
  name: "TJ's Restaurant",
  email: "contacto@tjs.example",
  user_id: 9,
};

const usuario: AdminUser = {
  id: 9,
  username: "tjs.admin",
  role: "prueba",
  is_admin: false,
  is_super_admin: false,
  status: "active",
  requested_plan: null,
  created_at: "2026-12-01T10:00:00Z",
  email: "dueno@tjs.example",
  display_name: "Dueño TJ",
};

const labels = { linkedLabel: "Vinculado", notLinkedLabel: "Sin vincular", roleLabel: "Prueba" };

test("sigue coincidiendo por contacto, correo y usuario", () => {
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "restaurant", labels), true);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "contacto@tjs", labels), true);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "tjs.admin", labels), true);
});

test("coincide por correo y nombre visible de la cuenta vinculada", () => {
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "dueno@tjs", labels), true);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "dueño tj", labels), true);
});

test("coincide por rol y estado de la cuenta, y por la etiqueta de vínculo", () => {
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "prueba", labels), true);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "active", labels), true);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "vinculado", labels), true);
});

test("sin vincular: coincide por la etiqueta y no por datos de cuenta ajenos", () => {
  const libre: PortalVinculo = { ...vinculo, user_id: null };
  const sinRol = { ...labels, roleLabel: "" };
  assert.equal(matchesPortalVinculoSearch(libre, undefined, "sin vincular", sinRol), true);
  assert.equal(matchesPortalVinculoSearch(libre, undefined, "dueno@tjs", sinRol), false);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "factura", labels), false);
  assert.equal(matchesPortalVinculoSearch(vinculo, usuario, "", labels), true);
});
