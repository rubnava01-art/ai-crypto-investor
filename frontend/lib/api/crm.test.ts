// Invalidación cruzada CRM → Portal (2026-12-30): GET
// /portal/vinculos devuelve todos los contactos en vivo (nombre,
// correo, user_id) y su lista se memoiza 60 s en cliente; crear,
// editar o borrar un contacto debe invalidar ese memo, o el gestor
// de vínculos muestra el nombre viejo (o no muestra el alta) hasta
// que el memo expira.
import test from "node:test";
import assert from "node:assert/strict";
import { crmApi } from "./crm";
import { portalApi } from "./portal";

test("mutar un contacto invalida el memo de vínculos del Portal", async () => {
  const counts = new Map<string, number>();
  const prevFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const path = new URL(String(url)).pathname;
    const method = init?.method ?? "GET";
    const key = `${method} ${path}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    const body = method === "GET" ? [] : { id: 1, name: "Ana" };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
  try {
    const vinculos = "GET /api/business/marketing/portal/vinculos";
    await portalApi.listVinculos();
    await portalApi.listVinculos();
    assert.equal(counts.get(vinculos), 1, "la segunda lectura sale del memo");

    await crmApi.updateContact(1, { name: "Ana María" });
    await portalApi.listVinculos();
    assert.equal(counts.get(vinculos), 2, "editar el contacto fuerza relectura");

    await crmApi.createContact({ name: "Nuevo" });
    await portalApi.listVinculos();
    assert.equal(counts.get(vinculos), 3, "crear un contacto fuerza relectura");

    await crmApi.deleteContact(1);
    await portalApi.listVinculos();
    assert.equal(counts.get(vinculos), 4, "borrar un contacto fuerza relectura");
  } finally {
    globalThis.fetch = prevFetch;
  }
});
