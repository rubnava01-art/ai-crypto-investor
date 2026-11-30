// Integridad de datos de Rutas de aprendizaje (2026-11-30): cada paso
// enlaza contenido real de la plataforma, los conteos se derivan de los
// pasos enlazados y la ruta en preparación no tiene acción de empezar.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  ROADMAPS,
  isProjectUnlocked,
  isStepUnlocked,
  recommendRoadmap,
  roadmapBySlug,
  roadmapCounts,
  type Roadmap,
} from "./roadmaps";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const appDir = (rel: string) =>
  fileURLToPath(new URL(`../app/${rel}`, import.meta.url));

/** Un href existe si su ruta tiene page.tsx; un ancla /estudiar#id exige
 * además que el id de sección esté en app/estudiar/page.tsx. */
function hrefExists(href: string): boolean {
  const [path, anchor] = href.split("#");
  const page = path === "/" ? "page.tsx" : `${path.replace(/^\//, "")}/page.tsx`;
  if (!existsSync(appDir(page))) return false;
  if (!anchor) return true;
  const src = readFileSync(appDir("estudiar/page.tsx"), "utf8");
  return src.includes(`id="${anchor}"`);
}

/** Todas las claves i18n que una ruta referencia (títulos, pasos,
 * proyecto, FAQ, resultados, stack). */
function referencedKeys(roadmap: Roadmap): string[] {
  const keys = [roadmap.titleKey, roadmap.subtitleKey, roadmap.stackKey, ...roadmap.outcomeKeys];
  for (const s of roadmap.steps) keys.push(s.titleKey, s.descKey);
  if (roadmap.project) {
    keys.push(roadmap.project.titleKey, roadmap.project.descKey, ...roadmap.project.checklistKeys);
  }
  for (const f of roadmap.faq) keys.push(f.qKey, f.aKey);
  return keys;
}

test("roadmaps: 4 rutas, slugs únicos, una sola en preparación", () => {
  assert.equal(ROADMAPS.length, 4);
  assert.equal(new Set(ROADMAPS.map((r) => r.slug)).size, 4);
  assert.equal(ROADMAPS.filter((r) => r.comingSoon).length, 1);
  assert.equal(roadmapBySlug("agentes-ia-mcp")?.comingSoon, true);
  assert.equal(roadmapBySlug("no-existe"), undefined);
});

test("roadmaps: cada paso de una ruta real enlaza una página que existe", () => {
  for (const roadmap of ROADMAPS.filter((r) => !r.comingSoon)) {
    assert.ok(roadmap.steps.length > 0, `${roadmap.slug}: sin pasos`);
    const ids = new Set(roadmap.steps.map((s) => s.id));
    assert.equal(ids.size, roadmap.steps.length, `${roadmap.slug}: ids de paso duplicados`);
    for (const step of roadmap.steps) {
      assert.ok(step.href, `${roadmap.slug}/${step.id}: paso real sin href`);
      assert.ok(hrefExists(step.href as string), `${roadmap.slug}/${step.id}: href inexistente ${step.href}`);
    }
  }
});

test("roadmaps: los conteos coinciden con los ítems enlazados", () => {
  for (const roadmap of ROADMAPS.filter((r) => !r.comingSoon)) {
    const counts = roadmapCounts(roadmap);
    assert.ok(counts, `${roadmap.slug}: ruta real sin conteos`);
    assert.equal(counts?.modulos, roadmap.steps.length);
    assert.equal(
      counts?.practicas,
      roadmap.steps.filter((s) => s.kind === "practica").length,
    );
    assert.equal(counts?.proyectos, 1);
    assert.ok(roadmap.project, `${roadmap.slug}: ruta real sin proyecto final`);
  }
});

test("roadmaps: la ruta en preparación no tiene conteos, proyecto ni enlaces", () => {
  const coming = ROADMAPS.find((r) => r.comingSoon);
  assert.ok(coming);
  assert.equal(roadmapCounts(coming as Roadmap), null);
  assert.equal(coming?.project, null);
  for (const step of coming?.steps ?? []) {
    assert.equal(step.href, null, `${step.id}: paso planeado con href`);
    assert.equal(step.kind, "planeado");
  }
});

test("roadmaps: todas las claves i18n referenciadas existen en ES y EN", () => {
  for (const roadmap of ROADMAPS) {
    for (const key of referencedKeys(roadmap)) {
      const es = (dictEs.roadmaps as Record<string, string>)[key];
      const en = (dictEn.roadmaps as Record<string, string>)[key];
      assert.equal(typeof es, "string", `${roadmap.slug}: falta roadmaps.${key} en ES`);
      assert.ok(es.trim().length > 0, `${roadmap.slug}: roadmaps.${key} vacío en ES`);
      assert.equal(typeof en, "string", `${roadmap.slug}: falta roadmaps.${key} en EN`);
      assert.ok(en.trim().length > 0, `${roadmap.slug}: roadmaps.${key} vacío en EN`);
    }
  }
});

test("roadmaps: desbloqueo secuencial y proyecto al completar los pasos", () => {
  const roadmap = roadmapBySlug("emprendedor-digital");
  assert.ok(roadmap);
  const empty = { steps: [], project: false, completedAt: null };
  assert.equal(isStepUnlocked(roadmap as Roadmap, 0, empty), true);
  assert.equal(isStepUnlocked(roadmap as Roadmap, 1, empty), false);
  const oneDone = { steps: [roadmap?.steps[0].id ?? ""], project: false, completedAt: null };
  assert.equal(isStepUnlocked(roadmap as Roadmap, 1, oneDone), true);
  assert.equal(isStepUnlocked(roadmap as Roadmap, 2, oneDone), false);
  assert.equal(isProjectUnlocked(roadmap as Roadmap, empty), false);
  const allDone = {
    steps: roadmap?.steps.map((s) => s.id) ?? [],
    project: false,
    completedAt: null,
  };
  assert.equal(isProjectUnlocked(roadmap as Roadmap, allDone), true);
});

test("roadmaps: el ayudante recomienda la ruta con más puntos", () => {
  assert.equal(
    recommendRoadmap(["emprendedor-digital", "emprendedor-digital", "inversor-cripto"]),
    "emprendedor-digital",
  );
  assert.equal(
    recommendRoadmap(["inversor-cripto", "creador-contenido-ia", "inversor-cripto"]),
    "inversor-cripto",
  );
  assert.equal(
    recommendRoadmap(["creador-contenido-ia", "creador-contenido-ia", "creador-contenido-ia"]),
    "creador-contenido-ia",
  );
  // Empate: gana la primera en orden.
  assert.equal(
    recommendRoadmap(["emprendedor-digital", "inversor-cripto", "creador-contenido-ia"]),
    "emprendedor-digital",
  );
});
