import test from "node:test";
import assert from "node:assert/strict";
import { riesgoNivel } from "./riesgosNivel";

test("nivel alto solo cuando probabilidad e impacto empujan juntos", () => {
  assert.equal(riesgoNivel("alta", "alto"), "alto");
  assert.equal(riesgoNivel("alta", "medio"), "alto");
  assert.equal(riesgoNivel("media", "alto"), "alto");
});

test("nivel medio en los cruces intermedios", () => {
  assert.equal(riesgoNivel("alta", "bajo"), "medio");
  assert.equal(riesgoNivel("media", "medio"), "medio");
  assert.equal(riesgoNivel("baja", "alto"), "medio");
  assert.equal(riesgoNivel("baja", "medio"), "medio");
  assert.equal(riesgoNivel("media", "bajo"), "medio");
});

test("nivel bajo solo con ambas escalas en mínimo", () => {
  assert.equal(riesgoNivel("baja", "bajo"), "bajo");
});
