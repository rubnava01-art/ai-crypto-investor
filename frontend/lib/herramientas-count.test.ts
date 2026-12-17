import assert from "node:assert/strict";
import test from "node:test";
import { HERRAMIENTAS } from "./herramientas";
import { HERRAMIENTAS_COUNT } from "./herramientas-count";

test("HERRAMIENTAS_COUNT coincide con el catálogo real", () => {
  assert.equal(HERRAMIENTAS_COUNT, HERRAMIENTAS.length);
});
