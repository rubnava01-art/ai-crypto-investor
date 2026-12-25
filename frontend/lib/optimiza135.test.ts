// #135 (2026-12-24): metadata global alineada a gestión con IA,
// preconnect al API y robots sin pantallas de cuenta.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");
test("layout: título gestión IA y preconnect API", () => {
  const s = readSrc("app/layout.tsx");
  assert.ok(s.includes("Gestiona tu negocio con IA"));
  assert.ok(!s.includes("Invierte, estudia y crea"));
  assert.ok(s.includes('rel="preconnect" href="https://crypto-investor-api.onrender.com"'));
});
test("robots: públicas permitidas, cuenta fuera", () => {
  const r = readSrc("public/robots.txt");
  assert.ok(r.includes("Allow: /"));
  for (const p of ["/inicio", "/perfil", "/login"]) assert.ok(r.includes(`Disallow: ${p}`));
  assert.ok(!r.includes("Disallow: /herramientas"));
  assert.ok(!r.includes("Disallow: /estudiar"));
});
