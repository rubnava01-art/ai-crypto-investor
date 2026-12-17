// División F-5 del diccionario ES (2026-12-17): el núcleo público
// viaja en el primer pintado y los paneles autenticados cargan con
// import(). Estos tests fijan que la fusión es byte-idéntica al
// diccionario completo y que el núcleo cubre las páginas públicas.
import assert from "node:assert/strict";
import test from "node:test";
import { dictEs } from "./i18n/es";
import { dictEsCore, ES_APP_KEYS } from "./i18n/es-core";
import { dictEsApp } from "./i18n/es-app";
import { dictEn } from "./i18n/en";

function leaves(v: unknown): number {
  if (typeof v === "string") return 1;
  if (v && typeof v === "object") {
    return Object.values(v as Record<string, unknown>).reduce<number>(
      (n, x) => n + leaves(x),
      0,
    );
  }
  return 0;
}

test("la fusión núcleo + app reproduce el diccionario ES completo", () => {
  assert.deepEqual({ ...dictEsCore, ...dictEsApp }, dictEs);
  assert.deepEqual(
    [...ES_APP_KEYS].sort(),
    Object.keys(dictEsApp).sort(),
  );
});

test("el núcleo cubre las páginas públicas del primer pintado", () => {
  for (const ns of [
    "landing",
    "login",
    "tienda",
    "planes",
    "herramientas",
    "guest",
    "shell",
    "footer",
    "fundador",
    "aprende",
  ] as const) {
    assert.ok(ns in dictEsCore, `falta ${ns} en el núcleo`);
  }
  assert.ok(dictEsCore.landing.title.length > 0);
  assert.ok(dictEsCore.login.userLabel.length > 0);
});

test("paridad de hojas ES/EN intacta tras la división", () => {
  assert.equal(leaves(dictEs), leaves(dictEn));
});
