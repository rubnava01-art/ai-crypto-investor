// Anclas de /estudiar (2026-12-20): el enlace directo al Diplomado
// debe aterrizar en su sección, no arriba de la página.
import test from "node:test";
import assert from "node:assert/strict";

import { ESTUDIAR_SECTION_IDS, resolverAnclaEstudiar } from "./estudiarSecciones";

test("ancla de sección resuelve a su propia sección", () => {
  assert.deepEqual(resolverAnclaEstudiar("#estudiar-diplomado"), {
    elementoId: "estudiar-diplomado",
    seccionId: "estudiar-diplomado",
  });
  for (const id of ESTUDIAR_SECTION_IDS) {
    assert.equal(resolverAnclaEstudiar(`#${id}`)?.seccionId, id);
  }
});

test("ancla de herramienta resuelve a la sección Clases", () => {
  assert.deepEqual(resolverAnclaEstudiar("#herramienta-bitcoin"), {
    elementoId: "herramienta-bitcoin",
    seccionId: "estudiar-clases",
  });
});

test("ancla desconocida o vacía no fuerza desplazamiento", () => {
  assert.equal(resolverAnclaEstudiar(""), null);
  assert.equal(resolverAnclaEstudiar("#"), null);
  assert.equal(resolverAnclaEstudiar("#otra-cosa"), null);
});
