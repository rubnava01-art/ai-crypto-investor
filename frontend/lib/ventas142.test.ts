import test from "node:test";
import assert from "node:assert/strict";
import config from "../next.config.mjs";
test("#142 enlaces cortos de venta", async () => {
  const r = await config.redirects();
  assert.ok(r.some((x:any)=>x.source==="/muestra" && x.destination.includes("MUESTRA2026")));
  assert.ok(r.some((x:any)=>x.source==="/ideas"));
});
