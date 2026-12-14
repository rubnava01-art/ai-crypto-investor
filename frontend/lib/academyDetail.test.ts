// Tests de savingsInfo/pdfCount (lib/academyDetail.ts, potencia
// Academia 2026-12-14): el ahorro del Pack solo se muestra cuando el
// servidor lo calculó desde precios reales y es positivo.
// Se corre con el runner de Node: `npm test` en frontend.
import test from "node:test";
import assert from "node:assert/strict";
import { pdfCount, savingsInfo } from "./academyDetail.ts";

test("savingsInfo muestra el ahorro real del Pack", () => {
  assert.deepEqual(savingsInfo("119.94", "59.95"), {
    separateTotal: "119.94",
    savings: "59.95",
  });
});

test("savingsInfo sin datos del servidor no inventa ahorro", () => {
  assert.equal(savingsInfo(null, null), null);
  assert.equal(savingsInfo(undefined, "59.95"), null);
  assert.equal(savingsInfo("119.94", undefined), null);
});

test("savingsInfo con ahorro cero o negativo no se muestra", () => {
  assert.equal(savingsInfo("59.99", "0"), null);
  assert.equal(savingsInfo("59.99", "-5"), null);
});

test("savingsInfo con valores no numéricos no se muestra", () => {
  assert.equal(savingsInfo("abc", "59.95"), null);
});

test("pdfCount cuenta las descargas reales", () => {
  assert.equal(pdfCount([{ course_id: 1 }, { course_id: 2 }]), 2);
  assert.equal(pdfCount([]), 0);
  assert.equal(pdfCount(null), 0);
  assert.equal(pdfCount(undefined), 0);
});
