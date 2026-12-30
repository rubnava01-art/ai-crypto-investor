import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("#141 compress+cache+skip",()=>{const c=readFileSync(new URL("../next.config.mjs",import.meta.url),"utf8");assert.ok(c.includes("compress: true"));assert.ok(c.includes("immutable"));const l=readFileSync(new URL("../app/layout.tsx",import.meta.url),"utf8");assert.ok(l.includes("#contenido"));});
