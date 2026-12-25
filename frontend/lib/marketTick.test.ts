import test from "node:test";
import assert from "node:assert/strict";
import { applyLiveTick, TICK_REFRESH_MS } from "./marketTick";

test("primer tick de un símbolo crea la entrada", () => {
  const next = applyLiveTick({}, "BTC", 97000, 1000);
  assert.deepEqual(next, { BTC: { price: 97000, at: 1000 } });
});

test("mismo precio y marca reciente: misma referencia, sin re-render", () => {
  const prev = { BTC: { price: 97000, at: 1000 } };
  const next = applyLiveTick(prev, "BTC", 97000, 1000 + TICK_REFRESH_MS - 1);
  assert.equal(next, prev);
});

test("mismo precio pero marca vieja: refresca la frescura", () => {
  const prev = { BTC: { price: 97000, at: 1000 } };
  const at = 1000 + TICK_REFRESH_MS;
  const next = applyLiveTick(prev, "BTC", 97000, at);
  assert.notEqual(next, prev);
  assert.deepEqual(next.BTC, { price: 97000, at });
});

test("precio distinto actualiza al instante y conserva los demás", () => {
  const prev = { BTC: { price: 97000, at: 1000 }, ETH: { price: 3400, at: 1000 } };
  const next = applyLiveTick(prev, "BTC", 97100, 2000);
  assert.deepEqual(next.BTC, { price: 97100, at: 2000 });
  assert.equal(next.ETH, prev.ETH);
});

test("símbolo nuevo no toca las entradas existentes", () => {
  const prev = { BTC: { price: 97000, at: 1000 } };
  const next = applyLiveTick(prev, "ETH", 3400, 2000);
  assert.equal(next.BTC, prev.BTC);
  assert.deepEqual(next.ETH, { price: 3400, at: 2000 });
});
