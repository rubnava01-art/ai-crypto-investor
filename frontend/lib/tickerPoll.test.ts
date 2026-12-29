import test from "node:test";
import assert from "node:assert/strict";
import { applyTickerPoll, sameTicker } from "./tickerPoll";
import type { MarketTickerResponse } from "./api/types";

const ticker: MarketTickerResponse = {
  symbol: "BTC/USD",
  last: 97000.5,
  source: "kraken",
  updated_utc: "2026-12-26T14:00:00Z",
  stale: false,
};

test("una respuesta idéntica conserva la referencia anterior", () => {
  const next = { ...ticker };
  assert.equal(applyTickerPoll(ticker, next), ticker);
  assert.equal(sameTicker(ticker, next), true);
});

test("sin ticker previo se adopta la respuesta nueva", () => {
  assert.equal(applyTickerPoll(null, ticker), ticker);
  assert.equal(sameTicker(null, ticker), false);
});

test("un precio distinto actualiza al instante", () => {
  const next = { ...ticker, last: 97100 };
  assert.equal(applyTickerPoll(ticker, next), next);
});

test("la marca stale o la hora nueva actualizan aunque el precio no cambie", () => {
  const stale = { ...ticker, stale: true };
  assert.equal(applyTickerPoll(ticker, stale), stale);
  const newer = { ...ticker, updated_utc: "2026-12-26T14:00:10Z" };
  assert.equal(applyTickerPoll(ticker, newer), newer);
});

test("sin precio (last null) repetido tampoco re-renderiza", () => {
  const nodata = { ...ticker, last: null };
  assert.equal(applyTickerPoll(nodata, { ...nodata }), nodata);
  assert.equal(applyTickerPoll(nodata, ticker), ticker);
});
