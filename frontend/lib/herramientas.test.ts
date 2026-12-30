// Tests del catálogo de herramientas (lib/herramientas.ts, TBT-Herramientas
// FASE 2, 2026-11-24). Se corre con el runner de Node: `npm test` en
// frontend (Node 24, sin dependencias: herramientas.ts y los diccionarios
// son módulos TS erasables; PLAN_FEATURE_KEYS se importa de lib/planes
// — sin JSX ni next/link — y se replica su cálculo acumulativo, el
// mismo que PlanesCompare).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HERRAMIENTAS } from "./herramientas";
import { getHerramientasSeo, herramientasFaqJsonLd } from "./herramientasSeo";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";
import { PLAN_FEATURE_KEYS as PLAN_FEATURE_KEYS_SOURCE } from "./planes";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// PLAN_FEATURE_KEYS, importada de la fuente única en lib/planes.
const allKeys = PLAN_FEATURE_KEYS_SOURCE.flat();
assert.equal(allKeys.length, 14, `PLAN_FEATURE_KEYS debe tener 14 funciones, tiene ${allKeys.length}`);
const PLAN_FEATURE_KEYS: string[][] = PLAN_FEATURE_KEYS_SOURCE.map((keys) => [...keys]);
const PLAN_KEYS = ["esencial", "crecimiento", "total"];
const includedByPlan: Set<string>[] = PLAN_FEATURE_KEYS.map((_, i) =>
  new Set(PLAN_FEATURE_KEYS.slice(0, i + 1).flat()),
);
function planIndexForFeature(featureKey: string): number {
  return includedByPlan.findIndex((included) => included.has(featureKey));
}

test("corte de lanzamiento: exactamente 43 herramientas, ids únicos", () => {
  assert.equal(HERRAMIENTAS.length, 43);
  assert.equal(new Set(HERRAMIENTAS.map((t) => t.id)).size, 43);
});

test("nunca: ajustador, terminal, usuarios, privacidad, perfil ni chat", () => {
  const forbidden = ["ajustador", "terminal", "usuarios", "privacidad", "perfil", "chat"];
  for (const tool of HERRAMIENTAS) {
    assert.ok(!forbidden.includes(tool.id), `${tool.id} no debe aparecer en v1`);
  }
});

test("cada herramienta tiene plan válido derivado de PLAN_FEATURE_KEYS, salvo las libres sin plan", () => {
  const allFeatures = new Set(PLAN_FEATURE_KEYS.flat());
  // Sin plan asignado (acceso libre): Envíos (prototipo 2026-11-25) y las
  // 5 públicas 2026-12-11 (acceso libre decidido por Rubén 2026-12-12).
  const sinPlan = new Set(["envios", "precioVenta", "whatsapp", "contadorRedes", "puntoEquilibrio", "descuento", "asesorPodcast", "mapaCalor", "empresaUsa", "calculadoraLlc", "grantsUsa", "verificadorGrants", "asesoriaDeudas", "generadorIdeas", "estrategiaCamisetas", "llamadasResenas", "dropshippingIa"]);
  for (const tool of HERRAMIENTAS) {
    if (tool.featureKey === null) {
      assert.ok(sinPlan.has(tool.id), `solo las libres sin plan pueden tener featureKey null, no ${tool.id}`);
      assert.equal(tool.free, true, "una herramienta sin plan debe ser de acceso libre");
      continue;
    }
    assert.ok(allFeatures.has(tool.featureKey), `${tool.id}: featureKey ${tool.featureKey} no está en PLAN_FEATURE_KEYS`);
    const idx = planIndexForFeature(tool.featureKey);
    assert.ok(idx >= 0 && idx <= 2, `${tool.id}: sin plan mínimo válido`);
    assert.ok(PLAN_KEYS[idx], `${tool.id}: sin clave de plan`);
  }
});

test("categorías válidas y Espacio en Gestiona", () => {
  const valid = new Set(["invierte", "aprende", "crea", "gestiona"]);
  for (const tool of HERRAMIENTAS) {
    assert.ok(valid.has(tool.categoria), `${tool.id}: categoría ${tool.categoria} inválida`);
  }
  assert.equal(HERRAMIENTAS.find((t) => t.id === "espacio")?.categoria, "gestiona");
});

test("solo las 19 de acceso libre llevan el gancho sin cuenta", () => {
  const free = HERRAMIENTAS.filter((t) => t.free).map((t) => t.id).sort();
  assert.deepEqual(free, ["asesorPodcast", "asesoriaDeudas", "bitcoin", "calculadora", "calculadoraLlc", "contadorRedes", "descuento", "dropshippingIa", "empresaUsa", "envios", "estrategiaCamisetas", "generadorIdeas", "grantsUsa", "llamadasResenas", "mapaCalor", "precioVenta", "puntoEquilibrio", "verificadorGrants", "whatsapp"]);
});

test("cada herramienta tiene ruta existente y, si lleva ancla, ancla existente", () => {
  // Ficheros donde viven los ids de ancla de /estudiar y /crear.
  const anchorFiles = [
    "app/estudiar/page.tsx",
    "components/ClasesHerramientas.tsx",
    "components/CrearPanel.tsx",
  ].map((rel) => readFileSync(path.join(FRONTEND, rel), "utf8"));
  for (const tool of HERRAMIENTAS) {
    const [rawPath, hash] = tool.href.split("#");
    const pagePath = rawPath === "/" ? "app/page.tsx" : `app${rawPath}/page.tsx`;
    assert.ok(
      existsSync(path.join(FRONTEND, pagePath)),
      `${tool.id}: ruta ${tool.href} sin página (${pagePath})`,
    );
    if (hash) {
      const pageSrc = readFileSync(path.join(FRONTEND, pagePath), "utf8");
      const found =
        pageSrc.includes(`id="${hash}"`) || anchorFiles.some((src) => src.includes(`id="${hash}"`));
      assert.ok(found, `${tool.id}: ancla #${hash} no encontrada en ${tool.href}`);
    }
  }
});

test("cada herramienta tiene Desc y Límite no vacíos en ES y EN", () => {
  for (const tool of HERRAMIENTAS) {
    for (const [lang, dict] of [
      ["es", dictEs],
      ["en", dictEn],
    ] as const) {
      const desc = dict.herramientas[`${tool.id}Desc`];
      const limit = dict.herramientas[`${tool.id}Limit`];
      assert.ok(typeof desc === "string" && desc.trim() !== "", `${tool.id}: falta herramientas.${tool.id}Desc en ${lang}`);
      assert.ok(typeof limit === "string" && limit.trim() !== "", `${tool.id}: falta herramientas.${tool.id}Limit en ${lang}`);
    }
  }
});

test("ninguna tarjeta promete ganancias ni inventa precios", () => {
  const banned = /ganar[aá]s|dinero seguro|rentabilidad garantizada|100\s?%/i;
  for (const tool of HERRAMIENTAS) {
    for (const dict of [dictEs, dictEn]) {
      const text = `${dict.herramientas[`${tool.id}Desc`]} ${dict.herramientas[`${tool.id}Limit`]}`;
      assert.ok(!banned.test(text), `${tool.id}: texto con promesa no permitida`);
    }
  }
});

// Pack SEO herramientas (Gemini, 2026-11-26; fuente:
// ~/workspace/gemini-tareas/pack-seo-herramientas-2026-11-26.md):
// 43 títulos SEO, 43 meta descripciones y 43 FAQs como claves i18n
// (herramientas.<id>SeoTitle|SeoDesc|SeoFaqQ|SeoFaqA). ES es copia
// exacta del pack; EN es su traducción. El título no puede pasar de 60
// caracteres ni la descripción de 160 (límites de Google en resultados).
// Ojo: los conteos que trae el propio pack están mal en varios ítems
// (p. ej. invertir dice 58/145 y el texto real mide 57/142): lo que
// vale es la longitud real del texto, que es lo que mide este test.
test("pack SEO: 43 títulos ≤60, 43 descripciones ≤160, 43 FAQs presentes, ES y EN", () => {
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    const seo = getHerramientasSeo(dict.herramientas);
    assert.equal(seo.length, 43, `pack SEO ${lang}: deben ser 43 entradas`);
    assert.deepEqual(
      seo.map((s) => s.id),
      HERRAMIENTAS.map((t) => t.id),
      `pack SEO ${lang}: una entrada por herramienta del catálogo, en orden`,
    );
    for (const s of seo) {
      assert.ok(
        s.seoTitle.length > 0 && s.seoTitle.length <= 60,
        `${s.id} (${lang}): título SEO de ${s.seoTitle.length} caracteres (máx. 60): ${s.seoTitle}`,
      );
      assert.ok(
        s.seoDesc.length > 0 && s.seoDesc.length <= 160,
        `${s.id} (${lang}): descripción SEO de ${s.seoDesc.length} caracteres (máx. 160)`,
      );
      assert.ok(s.faqQ.trim() !== "" && s.faqQ.endsWith("?"), `${s.id} (${lang}): FAQ sin pregunta`);
      assert.ok(s.faqA.trim() !== "", `${s.id} (${lang}): FAQ sin respuesta`);
    }
  }
});

test("pack SEO: FAQPage JSON-LD con 43 preguntas y respuestas no vacías", () => {
  const ld = herramientasFaqJsonLd(dictEs.herramientas);
  assert.equal(ld["@type"], "FAQPage");
  assert.equal(ld.mainEntity.length, 43);
  for (const q of ld.mainEntity) {
    assert.equal(q["@type"], "Question");
    assert.ok(q.name.trim() !== "" && q.name.endsWith("?"), `pregunta vacía o sin ?: ${q.name}`);
    assert.equal(q.acceptedAnswer["@type"], "Answer");
    assert.ok(q.acceptedAnswer.text.trim() !== "", `respuesta vacía para: ${q.name}`);
  }
});

test("pack SEO: sin promesas ni precios inventados en títulos, descripciones y FAQs", () => {
  const banned = /ganar[aá]s|dinero seguro|rentabilidad garantizada|100\s?%/i;
  for (const dict of [dictEs, dictEn]) {
    for (const s of getHerramientasSeo(dict.herramientas)) {
      assert.ok(
        !banned.test(`${s.seoTitle} ${s.seoDesc} ${s.faqA}`),
        `${s.id}: texto SEO con promesa no permitida`,
      );
    }
  }
});

// H-02 (ronda de correcciones QA, 2026-11-24): «Ver en qué plan va»
// navega a /#plan-<clave>; Landing debe desplazar al ancla tras la
// hidratación, cuando PlanesPanel (dynamic ssr: false) ya existe.
test("H-02: Landing reintenta el desplazamiento a #plan-* tras hidratar", () => {
  const landingSrc = readFileSync(path.join(FRONTEND, "components/Landing.tsx"), "utf8");
  assert.ok(landingSrc.includes('hash.startsWith("#plan-")'), "Landing debe detectar #plan-* en la URL");
  assert.ok(landingSrc.includes("document.getElementById(id)"), "Landing debe buscar el elemento del plan");
  assert.ok(landingSrc.includes("scrollIntoView()"), "Landing debe desplazar al elemento del plan");
  const planesSrc = readFileSync(path.join(FRONTEND, "components/PlanesPanel.tsx"), "utf8");
  const planesLibSrc = readFileSync(path.join(FRONTEND, "lib/planes.ts"), "utf8");
  assert.ok(planesSrc.includes("PLAN_CARD_IDS"), "PlanesPanel debe usar PLAN_CARD_IDS de lib/planes");
  for (const id of ["plan-esencial", "plan-crecimiento", "plan-total"]) {
    assert.ok(planesLibSrc.includes(`"${id}"`), `lib/planes debe tener el id ${id}`);
  }
});

// R-01 (ronda final QA re-validación, 2026-11-24): el gancho libre
// navega a /estudiar#herramienta-*; /estudiar debe desplazar al ancla
// tras la hidratación, cuando ClasesPanel (dynamic ssr: false) ya
// existe. Desde 2026-12-20 el reintento atiende también las anclas
// de sección #estudiar-* vía resolverAnclaEstudiar (antes
// #estudiar-diplomado aterrizaba arriba y el Diplomado no se
// encontraba); la resolución pura se prueba en estudiarSecciones.test.
test("R-01: /estudiar reintenta el desplazamiento a #herramienta-* tras hidratar", () => {
  const estudiarSrc = readFileSync(path.join(FRONTEND, "app/estudiar/page.tsx"), "utf8");
  assert.ok(estudiarSrc.includes("resolverAnclaEstudiar(hash)"), "/estudiar debe resolver el ancla de la URL");
  assert.ok(estudiarSrc.includes("document.getElementById(destino.elementoId)"), "/estudiar debe buscar el elemento del ancla");
  assert.ok(estudiarSrc.includes("scrollIntoView()"), "/estudiar debe desplazar al elemento del ancla");
  const clasesSrc = readFileSync(path.join(FRONTEND, "components/ClasesHerramientas.tsx"), "utf8");
  for (const id of ["herramienta-calculadora", "herramienta-bitcoin", "herramienta-rentabilidad"]) {
    assert.ok(clasesSrc.includes(`"${id}"`), `ClasesHerramientas debe tener el id ${id}`);
  }
});

// T-3 (plan servicios-calc, 2026-11-25): la lista de salto del panel
// de Clases incluye la 6ª entrada con su ancla (el test genérico de
// anclas no verifica la lista de salto).
test("T-3: la lista de salto de Clases incluye #herramienta-rentabilidad", () => {
  const clasesSrc = readFileSync(path.join(FRONTEND, "components/ClasesHerramientas.tsx"), "utf8");
  assert.ok(
    clasesSrc.includes('{ href: "#herramienta-rentabilidad", label: t.clases.rentTitle }'),
    "la lista jump debe tener la 6ª entrada a #herramienta-rentabilidad",
  );
  assert.ok(clasesSrc.includes('id="herramienta-rentabilidad"'), "falta el ToolCard herramienta-rentabilidad");
  assert.ok(clasesSrc.includes('num="6"'), "la calculadora de rentabilidad debe ser la nº 6");
  assert.ok(
    clasesSrc.includes('className="inline-flex min-h-[44px] items-center rounded-full border border-zinc-700'),
    "las píldoras de salto deben medir 44px (H-05)",
  );
});

// D-2 (plan servicios-calc): ai7Desc cuenta 6 herramientas — tres sin
// registro y tres dentro de la cuenta — en ambos idiomas.
// CORRECCIÓN (arreglos rápidos, 2026-11-25): el plan original decía
// "dos sin registro y cuatro dentro", pero la rentabilidad es
// solo-navegador, sin fetch ni sesión — como la calculadora y Bitcoin —
// así que el reparto honesto es 3 + 3 (ai7Desc y ai7Limit coinciden).
test("ai7Desc: seis herramientas, tres sin registro y tres dentro de tu cuenta", () => {
  assert.ok(dictEs.landing.ai7Desc.includes("Seis"), `ai7Desc ES: ${dictEs.landing.ai7Desc}`);
  assert.ok(dictEs.landing.ai7Desc.includes("tres funcionan sin registro y tres dentro"), `ai7Desc ES: ${dictEs.landing.ai7Desc}`);
  assert.ok(dictEn.landing.ai7Desc.includes("Six"), `ai7Desc EN: ${dictEn.landing.ai7Desc}`);
  assert.ok(dictEn.landing.ai7Desc.includes("three work without sign-in and three inside"), `ai7Desc EN: ${dictEn.landing.ai7Desc}`);
});

// D-3 / B-1 (plan servicios-calc): la banda de servicios es un bloque
// estático fuera de HERRAMIENTAS — sin featureKey, sin badge de plan —
// con sus 10 claves i18n en ES y EN y un solo CTA a /contacto.
test("servicios: banda estática fuera de HERRAMIENTAS, sin precio, CTA a /contacto", () => {
  for (const id of ["camisetas", "publicidad", "marketing"]) {
    assert.ok(!HERRAMIENTAS.some((t) => t.id === id), `el servicio ${id} no debe ser entrada de HERRAMIENTAS`);
  }
  const sectionSrc = readFileSync(path.join(FRONTEND, "components/HerramientasSection.tsx"), "utf8");
  assert.ok(sectionSrc.includes("h.serviciosTitle"), "la banda debe usar t.herramientas.serviciosTitle");
  assert.ok(sectionSrc.includes("h.serviciosQuoteCta"), "la banda debe usar t.herramientas.serviciosQuoteCta");
  assert.ok(sectionSrc.includes('href="/contacto"'), "el CTA de cada servicio debe ir a /contacto");
  for (const key of [
    "serviciosTitle",
    "serviciosIntro",
    "serviciosEyebrow",
    "serviciosQuoteCta",
    "servicioCamisetasTitle",
    "servicioCamisetasDesc",
    "servicioPublicidadTitle",
    "servicioPublicidadDesc",
    "servicioMarketingTitle",
    "servicioMarketingDesc",
  ]) {
    for (const [lang, dict] of [
      ["es", dictEs],
      ["en", dictEn],
    ] as const) {
      const value = dict.herramientas[key];
      assert.ok(typeof value === "string" && value.trim() !== "", `herramientas.${key} falta o está vacía en ${lang}`);
    }
  }
});
