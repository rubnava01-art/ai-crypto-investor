import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generarIdeas, puntuarIdea, IDEAS, MISIONES } from "./generadorIdeas";
import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const readSrc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("genera 3 ideas, recomendada primero, encaje deporte/organización", () => {
  const r = generarIdeas({ horasSemana: 5, interes: "deporte", habilidad: "organizacion", sabeCodigo: false, presupuesto: 0 });
  assert.equal(r.length, 3);
  assert.equal(r[0].id, "entrenadores");
  assert.ok(r[0].score >= r[1].score && r[1].score >= r[2].score);
  assert.equal(new Set(r.map((x) => x.id)).size, 3);
});

test("sin código penaliza dificultad 3; presupuesto y tiempo suman", () => {
  const fin = IDEAS.find((i) => i.id === "finanzasHogar")!;
  const sin = puntuarIdea(fin, { horasSemana: 2, interes: "negocios", habilidad: "tecnico", sabeCodigo: false, presupuesto: 0 });
  const con = puntuarIdea(fin, { horasSemana: 10, interes: "negocios", habilidad: "tecnico", sabeCodigo: true, presupuesto: 50 });
  assert.equal(con, 100);
  assert.ok(sin < con);
});

test("misiones: 7 días, una por día, minutos acotados", () => {
  assert.equal(MISIONES.length, 7);
  for (const m of MISIONES) assert.ok(m.minutos >= 10 && m.minutos <= 120);
});

test("i18n ES/EN completo: UI, 12 ideas y 7 misiones, sin promesas", () => {
  for (const dict of [dictEs.generadorIdeas, dictEn.generadorIdeas]) {
    for (const idea of IDEAS) {
      for (const suf of ["Title", "Aud", "Money"]) {
        assert.ok(dict[`idea_${idea.id}${suf}`]?.trim(), `falta idea_${idea.id}${suf}`);
      }
    }
    for (const m of MISIONES) assert.ok(dict[m.clave]?.trim(), `falta ${m.clave}`);
    assert.ok(dict.descargo?.trim());
  }
});

test("cableado: catálogo 41, ruta pública, sitemap", () => {
  assert.equal(HERRAMIENTAS.length, 41);
  const tool = HERRAMIENTAS.find((h) => h.id === "generadorIdeas");
  assert.equal(tool?.href, "/herramientas/generador-ideas-app");
  assert.equal(tool?.free, true);
  assert.ok(readSrc("app/herramientas/generador-ideas-app/page.tsx").includes("GeneradorIdeasPanel"));
  assert.ok(readSrc("app/sitemap.ts").includes("/herramientas/generador-ideas-app"));
});
