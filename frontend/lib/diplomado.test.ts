// Tests del Diplomado de IA (lib/diplomado.ts): estructura curricular
// completa (6 módulos, 24 lecciones), contenido original con objetivo
// + conceptos + estrategia + reto en es/en, videos solo de fuentes
// verificadas, horas calculadas de los minutos reales y certificado
// solo al 100%. Runner de Node: `npm test` en frontend.
import test from "node:test";
import assert from "node:assert/strict";
import {
  DIPLOMADO_LOGROS,
  DIPLOMADO_MODULOS,
  DIPLOMADO_SQUARE_URL,
  DIPLOMADO_TOTAL_LECCIONES,
  DIPLOMADO_TOTAL_MINUTOS,
  DIPLOMADO_TOTAL_VIDEOS,
  diplomadoHorasEstimadas,
  diplomadoProgreso,
  diplomadoProgresoModulo,
} from "./diplomado";

const DOMINIOS_VERIFICADOS = [
  "https://www.youtube.com/",
  "https://www.elementsofai.com/",
  "https://developers.google.com/",
  "https://github.com/microsoft/",
  "https://learn.microsoft.com/",
];

test("estructura: 6 módulos con 3–5 lecciones cada uno, 24 en total", () => {
  assert.equal(DIPLOMADO_MODULOS.length, 6);
  for (const m of DIPLOMADO_MODULOS) {
    assert.ok(m.lecciones.length >= 3 && m.lecciones.length <= 5, m.id);
    assert.ok(m.es.titulo.length > 0 && m.en.titulo.length > 0);
    assert.ok(m.es.descripcion.length > 0 && m.en.descripcion.length > 0);
  }
  assert.equal(DIPLOMADO_TOTAL_LECCIONES, 24);
  const ids = DIPLOMADO_MODULOS.flatMap((m) => m.lecciones.map((l) => l.id));
  assert.equal(new Set(ids).size, ids.length, "ids de lección únicos");
});

test("cada lección: objetivo, conceptos, estrategia y reto en es y en", () => {
  for (const m of DIPLOMADO_MODULOS) {
    for (const l of m.lecciones) {
      assert.ok(l.minutos >= 15 && l.minutos <= 90, l.id);
      for (const lang of ["es", "en"] as const) {
        const t = l[lang];
        assert.ok(t.titulo.length > 5, `${l.id} ${lang} titulo`);
        assert.ok(t.objetivo.length > 20, `${l.id} ${lang} objetivo`);
        assert.ok(t.conceptos.length >= 3, `${l.id} ${lang} conceptos`);
        assert.ok(t.estrategia.length > 40, `${l.id} ${lang} estrategia`);
        assert.ok(t.reto.length > 40, `${l.id} ${lang} reto`);
      }
    }
  }
});

test("videos: solo fuentes verificadas, 1–2 por lección", () => {
  for (const m of DIPLOMADO_MODULOS) {
    for (const l of m.lecciones) {
      assert.ok(l.videos.length >= 1 && l.videos.length <= 2, l.id);
      for (const v of l.videos) {
        assert.ok(
          DOMINIOS_VERIFICADOS.some((d) => v.url.startsWith(d)),
          `${l.id} video no verificado: ${v.url}`,
        );
        assert.ok(v.titulo.length > 0 && v.fuente.length > 0);
      }
    }
  }
});

test("horas estimadas: calculadas de los minutos reales por lección", () => {
  const suma = DIPLOMADO_MODULOS.reduce(
    (n, m) => n + m.lecciones.reduce((s, l) => s + l.minutos, 0),
    0,
  );
  assert.equal(DIPLOMADO_TOTAL_MINUTOS, suma);
  assert.equal(diplomadoHorasEstimadas(), Math.round((suma / 60) * 2) / 2);
  assert.ok(diplomadoHorasEstimadas() >= 10 && diplomadoHorasEstimadas() <= 20);
});

test("progreso: certificado solo al completar el 100%", () => {
  const vacio = diplomadoProgreso(new Set());
  assert.deepEqual(vacio, { hechas: 0, total: 24, porcentaje: 0, completo: false });

  const todas = new Set(
    DIPLOMADO_MODULOS.flatMap((m) => m.lecciones.map((l) => l.id)),
  );
  const lleno = diplomadoProgreso(todas);
  assert.equal(lleno.porcentaje, 100);
  assert.equal(lleno.completo, true);

  const parcial = new Set([...todas].slice(0, 23));
  assert.equal(diplomadoProgreso(parcial).completo, false);

  // Ids desconocidos no cuentan.
  assert.equal(diplomadoProgreso(new Set(["no-existe"])).hechas, 0);

  const m1 = DIPLOMADO_MODULOS[0];
  const p1 = diplomadoProgresoModulo(
    m1,
    new Set(m1.lecciones.slice(0, 2).map((l) => l.id)),
  );
  assert.deepEqual(p1, { hechas: 2, total: 4, porcentaje: 50 });
});

test("pago: checkout Square oficial del Diplomado", () => {
  assert.equal(DIPLOMADO_SQUARE_URL, "https://square.link/u/ij3U3liY");
  assert.ok(DIPLOMADO_SQUARE_URL.startsWith("https://square.link/"));
});

test("calidad: un logro por módulo en es/en y videos únicos contados", () => {
  assert.equal(DIPLOMADO_LOGROS.length, DIPLOMADO_MODULOS.length);
  const ids = new Set(DIPLOMADO_MODULOS.map((m) => m.id));
  for (const logro of DIPLOMADO_LOGROS) {
    assert.ok(ids.has(logro.moduloId), logro.moduloId);
    assert.ok(logro.es.length > 40, `${logro.moduloId} es`);
    assert.ok(logro.en.length > 40, `${logro.moduloId} en`);
    // Sin promesas de empleo o ingresos en los resultados.
    assert.doesNotMatch(logro.es, /empleo garantizado|ingresos garantizados|ganar dinero/i);
    assert.doesNotMatch(logro.en, /guaranteed job|guaranteed income|make money/i);
  }
  const unicos = new Set(
    DIPLOMADO_MODULOS.flatMap((m) => m.lecciones.flatMap((l) => l.videos.map((v) => v.url))),
  );
  assert.equal(DIPLOMADO_TOTAL_VIDEOS, unicos.size);
  assert.ok(DIPLOMADO_TOTAL_VIDEOS >= 13);
});
