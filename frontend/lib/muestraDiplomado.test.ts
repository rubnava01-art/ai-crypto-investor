import assert from "node:assert/strict";
import { test } from "node:test";
import { DIPLOMADO_MODULOS } from "./diplomado";
import { MUESTRA_RUTA, esLeccionMuestra, moduloMuestra } from "./muestraDiplomado";

test("la muestra es solo el Módulo 1 (Fundamentos, 4 lecciones)", () => {
  const m = moduloMuestra();
  assert.equal(m.id, "fundamentos");
  assert.equal(m.lecciones.length, 4);
  assert.deepEqual(
    m.lecciones.map((l) => l.id),
    ["f1-que-es-ia", "f2-historia", "f3-mapa", "f4-datos"],
  );
});

test("ninguna lección de los módulos 2–6 entra en la muestra", () => {
  for (const modulo of DIPLOMADO_MODULOS.slice(1)) {
    for (const leccion of modulo.lecciones) {
      assert.equal(esLeccionMuestra(leccion.id), false, leccion.id);
    }
  }
  assert.equal(DIPLOMADO_MODULOS.length, 6);
});

test("ruta pública de la muestra", () => {
  assert.equal(MUESTRA_RUTA, "/estudiar/diplomado/muestra");
});
