import test from "node:test";
import assert from "node:assert/strict";
import { applySlowLoadTick, applyElapsedTick, resetSlowLoad, INITIAL_SLOW_LOAD } from "./slowLoad";

test("antes de los 5 s no cambia el estado aunque siga cargando", () => {
  for (const secs of [1, 2, 3, 4]) {
    assert.equal(applySlowLoadTick(INITIAL_SLOW_LOAD, secs, true), INITIAL_SLOW_LOAD);
  }
});

test("a los 5 s cargando aparece el aviso con los segundos reales", () => {
  assert.deepEqual(applySlowLoadTick(INITIAL_SLOW_LOAD, 5, true), { slow: true, elapsed: 5 });
  const prev = { slow: true, elapsed: 5 };
  assert.deepEqual(applySlowLoadTick(prev, 6, true), { slow: true, elapsed: 6 });
});

test("mismo segundo visible conserva la referencia", () => {
  const prev = { slow: true, elapsed: 7 };
  assert.equal(applySlowLoadTick(prev, 7, true), prev);
});

test("si ya cargó no hay aviso, y el aviso visible se apaga al cargar", () => {
  assert.equal(applySlowLoadTick(INITIAL_SLOW_LOAD, 9, false), INITIAL_SLOW_LOAD);
  assert.equal(applySlowLoadTick({ slow: true, elapsed: 9 }, 10, false), INITIAL_SLOW_LOAD);
});

test("reiniciar un estado limpio conserva la referencia; uno con aviso se limpia", () => {
  assert.equal(resetSlowLoad(INITIAL_SLOW_LOAD), INITIAL_SLOW_LOAD);
  assert.equal(resetSlowLoad({ slow: true, elapsed: 8 }), INITIAL_SLOW_LOAD);
});

test("contador numérico: antes de 5 s conserva 0, desde 5 s avanza real", () => {
  for (const secs of [1, 2, 3, 4]) assert.equal(applyElapsedTick(0, secs), 0);
  assert.equal(applyElapsedTick(0, 5), 5);
  assert.equal(applyElapsedTick(5, 6), 6);
  assert.equal(applyElapsedTick(6, 6), 6);
  assert.equal(applyElapsedTick(9, 2), 0);
});
