// Tests del Asesor de podcast (lib/podcast.ts): estructura completa
// en el orden pedido (ficha, escaleta con tiempos, guía, notas),
// tiempos que suman la duración elegida, variantes solo con ideas
// amplias y ningún dato inventado (sin estadísticas ni citas).
// Runner de Node: `npm test` en frontend.
import test from "node:test";
import assert from "node:assert/strict";
import {
  esIdeaAmplia,
  escaletaAMarkdown,
  generarEscaleta,
} from "./podcast";

const base = {
  idea: "cómo vender tu primer producto digital sin audiencia",
  formato: "solitario" as const,
  duracion: "medio" as const,
  tono: "cercano" as const,
  lang: "es" as const,
};

test("generarEscaleta: rechaza idea vacía y demasiado larga", () => {
  assert.deepEqual(generarEscaleta({ ...base, idea: "  " }), { ok: false, error: "ideaVacia" });
  assert.deepEqual(generarEscaleta({ ...base, idea: "x".repeat(281) }), { ok: false, error: "ideaLarga" });
});

test("generarEscaleta: estructura completa en orden, 3 pilares en medio", () => {
  const r = generarEscaleta(base);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const e = r.valor;
  assert.equal(e.titulos.length, 3);
  assert.ok(e.angulo.includes("producto digital"));
  assert.ok(e.audiencia.length > 0);
  assert.equal(e.duracionMin, 15);
  assert.deepEqual(
    e.bloques.map((b) => b.id),
    ["gancho", "encuadre", "pilar1", "pilar2", "pilar3", "cierre"],
  );
  const suma = e.bloques.reduce((s, b) => s + b.minutos, 0);
  assert.ok(Math.abs(suma - 15) < 1e-9);
  for (const b of e.bloques) {
    assert.ok(b.apertura.length > 10, `apertura ${b.id}`);
    assert.ok(b.puntos.length >= 3, `puntos ${b.id}`);
    assert.ok(b.ejemploSlot.includes("ejemplo"), `slot ${b.id}`);
  }
  assert.ok(e.notasProduccion.length >= 5);
  assert.deepEqual(e.variantes, []);
  assert.equal(e.ideaAmplia, false);
});

test("generarEscaleta: corto suma 8 con 2 pilares; largo suma 30", () => {
  const corto = generarEscaleta({ ...base, duracion: "corto" });
  assert.equal(corto.ok, true);
  if (!corto.ok) return;
  assert.equal(corto.valor.duracionMin, 8);
  assert.deepEqual(
    corto.valor.bloques.map((b) => b.id),
    ["gancho", "encuadre", "pilar1", "pilar2", "cierre"],
  );
  const largo = generarEscaleta({ ...base, duracion: "largo" });
  assert.equal(largo.ok, true);
  if (!largo.ok) return;
  assert.equal(largo.valor.duracionMin, 30);
  assert.ok(Math.abs(largo.valor.bloques.reduce((s, b) => s + b.minutos, 0) - 30) < 1e-9);
});

test("esIdeaAmplia: genéricas y muy cortas sí; concretas no", () => {
  assert.equal(esIdeaAmplia("negocios"), true);
  assert.equal(esIdeaAmplia("Marketing"), true);
  assert.equal(esIdeaAmplia("ganar dinero"), true);
  assert.equal(esIdeaAmplia("cómo poner precio a camisetas personalizadas"), false);
});

test("generarEscaleta: idea amplia añade 2 variantes", () => {
  const r = generarEscaleta({ ...base, idea: "negocios" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor.ideaAmplia, true);
  assert.equal(r.valor.variantes.length, 2);
});

test("generarEscaleta: audiencia del usuario se respeta; formato y tono entran en notas", () => {
  const r = generarEscaleta({ ...base, audiencia: "vendedores de Etsy", formato: "entrevista", tono: "educativo" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor.audiencia, "vendedores de Etsy");
  assert.ok(r.valor.angulo.includes("vendedores de Etsy"));
  assert.ok(r.valor.notasProduccion[0].includes("Entrevista"));
  assert.ok(r.valor.notasProduccion[1].includes("Define"));
});

test("escaletaAMarkdown: secciones en orden y sin datos inventados", () => {
  const r = generarEscaleta({ ...base, idea: "marketing" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const md = escaletaAMarkdown(r.valor, "es");
  const i1 = md.indexOf("## 1.");
  const i2 = md.indexOf("## 2.");
  const i3 = md.indexOf("## 3.");
  const i4 = md.indexOf("## 4.");
  assert.ok(i1 >= 0 && i1 < i2 && i2 < i3 && i3 < i4);
  assert.ok(md.includes("Variantes de enfoque"));
  // Sin estadísticas inventadas: ningún % ni cifra de estudio.
  assert.ok(!/\d+\s?%/.test(md));
  assert.ok(!/según (un|el) estudio/i.test(md));
});

test("generarEscaleta en inglés: estructura y markdown en inglés", () => {
  const r = generarEscaleta({ ...base, idea: "pricing handmade candles for Etsy", lang: "en" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.valor.bloques[0].nombre, "Hook");
  const md = escaletaAMarkdown(r.valor, "en");
  assert.ok(md.includes("Episode quick sheet"));
  assert.ok(md.includes("Production and editing notes"));
});

test("ángulo central sin etiqueta duplicada (corrección 2026-12-14)", () => {
  // La ficha renderiza "Ángulo central: {angulo}"; el contenido no
  // debe traer su propia etiqueta o se duplica en pantalla y en el
  // markdown (detectado en la verificación en vivo del sync #98).
  const es = generarEscaleta(base);
  assert.equal(es.ok, true);
  if (!es.ok) return;
  assert.ok(!es.valor.angulo.startsWith("Ángulo central"));
  const mdEs = escaletaAMarkdown(es.valor, "es");
  assert.ok(!mdEs.includes("Ángulo central:** Ángulo central"));
  assert.ok(mdEs.includes("**Ángulo central:** Bajar"));

  const en = generarEscaleta({ ...base, idea: "pricing handmade candles", lang: "en" });
  assert.equal(en.ok, true);
  if (!en.ok) return;
  assert.ok(!en.valor.angulo.startsWith("Central angle"));
  const mdEn = escaletaAMarkdown(en.valor, "en");
  assert.ok(!mdEn.includes("Central angle:** Central angle"));
});
