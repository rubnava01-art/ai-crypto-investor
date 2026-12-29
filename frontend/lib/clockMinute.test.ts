import test from "node:test";
import assert from "node:assert/strict";
import { applyClockTick } from "./clockMinute";

test("mismo minuto: conserva la referencia (sin re-render)", () => {
  const prev = new Date("2026-12-27T06:00:05Z");
  assert.equal(applyClockTick(prev, new Date("2026-12-27T06:00:25Z")), prev);
  assert.equal(applyClockTick(prev, new Date("2026-12-27T06:00:59Z")), prev);
});

test("minuto nuevo: devuelve la fecha nueva", () => {
  const prev = new Date("2026-12-27T06:00:59Z");
  const next = new Date("2026-12-27T06:01:00Z");
  assert.equal(applyClockTick(prev, next), next);
});

test("cruce de hora y de día también actualiza", () => {
  const prev = new Date("2026-12-27T23:59:40Z");
  const next = new Date("2026-12-28T00:00:00Z");
  assert.equal(applyClockTick(prev, next), next);
});

test("un salto grande (pestaña dormida) actualiza de una vez", () => {
  const prev = new Date("2026-12-27T06:00:00Z");
  const next = new Date("2026-12-27T09:30:00Z");
  assert.equal(applyClockTick(prev, next), next);
});
