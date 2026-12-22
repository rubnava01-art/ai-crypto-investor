// Tests de la home breve (2026-12-15, orden de Rubén: "en home solo
// el inicio: saludos, el logo y una introducción rápida; la
// información, los registros y los planes; todo lo demás muévelo a
// Tools"). Sin harness de render en este repo: se verifica el
// cableado en el fuente, como rootWelcome.test.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HERRAMIENTAS } from "./herramientas";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("la home ya no carga la calculadora, el catálogo ni las secciones largas", () => {
  const landing = readSrc("components/Landing.tsx");
  // Imports y montajes reales (las menciones en comentarios que
  // explican el movimiento no cuentan como carga).
  for (const moved of [
    'from "./CompoundCalculator"',
    'import("./CompoundCalculator")',
    "<CompoundCalculator",
    'from "./HerramientasSection"',
    'import("./HerramientasSection")',
    "<HerramientasSection",
    'from "./PlanesPanel"',
    'import("./PlanesPanel")',
    "<PlanesPanel",
    'from "./PlanesCompare"',
    'import("./PlanesCompare")',
    "<PlanesCompare",
    'from "./LandingAi"',
    'import("./LandingAi")',
    "<LandingAi",
    "const securityItems",
    "moreModulesByCategory()",
  ]) {
    assert.ok(!landing.includes(moved), `Landing ya no debe cargar ${moved}: vive en Tools`);
  }
});

test("la home breve: saludo, registro, 4 áreas, herramientas y planes resumidos", () => {
  const landing = readSrc("components/Landing.tsx");
  // Registro protagonista (también lo cubre rootWelcome.test.ts).
  assert.ok(landing.includes('primaryHref="/login?mode=register"'), "CTA principal a registro");
  // Narrativa 2026-12-16: CTA secundario «Explorar la plataforma»
  // y prueba sin registro conservada como acción menor.
  assert.ok(landing.includes('secondaryHref="/estudiar/diplomado/muestra?code=MUESTRA2026"'), "CTA secundario Explorar la plataforma");
  assert.ok(!landing.includes('<GuestTrialButton variant="link" />'), "Probar sin registro sigue en la home como enlace de texto (hero 2026-12-16)");
  // 4 áreas con enlace a cada una. Master 2026-12-18 (menos
  // fricción): Invertir, Estudiar y Crear aterrizan en valor
  // público sin muro de login (calculadora libre, Aprende gratis
  // y catálogo); Gestionar sigue por /login?next=/crm porque el
  // CRM guarda datos privados.
  for (const href of ["/herramientas/calculadora-interes-compuesto", "/aprende", "/herramientas", "/login?next=/crm"]) {
    assert.ok(landing.includes(`href: "${href}"`), `falta el enlace de área ${href}`);
  }
  assert.ok(landing.includes('l.pillarEnterCta.replace("{area}", pillar.title)'), "CTA de área con su nombre");
  // Recorte 2026-12-17 (orden de Rubén): la home ya no trae sección
  // de Herramientas ni metodología; solo enlaza al catálogo y la
  // franja de confianza usa el conteo ligero verificado por test.
  assert.ok(!landing.includes("toolsCardTitle"), "sin tarjeta de herramientas en la home");
  assert.ok(!landing.includes("whoMethodTitle") && !landing.includes("methodStep"), "sin sección de metodología en la home");
  assert.ok(landing.includes("String(HERRAMIENTAS_COUNT)"), "conteo ligero de herramientas en la franja");
  assert.ok(landing.includes('href="/herramientas"'), "la home enlaza al catálogo en Tools");
  assert.equal(HERRAMIENTAS.length, 39, "el catálogo sigue en 39 herramientas");
  // Planes resumidos con precios de t.planes y anclas #plan-*.
  for (const id of ["plan-esencial", "plan-crecimiento", "plan-total"]) {
    assert.ok(landing.includes(`"${id}"`), `falta el ancla ${id} en la home`);
  }
  assert.ok(landing.includes('id="planes"'), "la home conserva la sección #planes");
  assert.ok(landing.includes('href="/planes"'), "la home enlaza al detalle de planes");
  assert.ok(
    landing.includes("`/login?mode=register&plan=${plan.planKey}`"),
    "cada plan resumido registra con su plan elegido",
  );
  // FAQ breve (3) + enlace al completo en Tools.
  assert.ok(landing.includes('href="/herramientas#preguntas-frecuentes"'), "la home enlaza al FAQ completo");
  assert.ok(!landing.includes("faqQ3"), "la 4ª pregunta vive solo en el FAQ completo de Tools");
  // La simulación queda visible sin repetirse: línea de confianza
  // del héroe («Simulación, sin dinero real») + sección transparente
  // + pie legal (hero de negocio pequeño, 2026-12-16).
  assert.ok(landing.includes("tagline={l.heroTagline}"), "el héroe conserva la línea de confianza con la simulación");
  assert.ok(landing.includes("l.simSectionBody"), "la sección transparente de simulación se mantiene");
  assert.ok(!landing.includes("{l.simNote}</p>"), "la nota de simulación ya no se duplica en Planes");
});

test("el contenido movido vive en PlatformGuide, montado en /herramientas", () => {
  const guide = readSrc("components/PlatformGuide.tsx");
  for (const piece of [
    "moreModulesByCategory",
    "securityItems",
    "LandingAi",
    "stageTitle",
    "howTitle",
    'id="preguntas-frecuentes"',
    "faqQ3",
    'href: "/planes#plan-esencial"',
    'href: "/planes#plan-crecimiento"',
    'href: "/planes#plan-total"',
  ]) {
    assert.ok(guide.includes(piece), `PlatformGuide debe contener ${piece}`);
  }
  const page = readSrc("app/herramientas/page.tsx");
  assert.ok(page.includes("<PlatformGuide />"), "/herramientas monta la guía bajo el catálogo");
  assert.ok(page.includes("<HerramientasSection"), "/herramientas conserva el catálogo");
});

test("la calculadora de interés compuesto tiene su página pública y el catálogo apunta ahí", () => {
  assert.ok(
    existsSync(path.join(FRONTEND, "app/herramientas/calculadora-interes-compuesto/page.tsx")),
    "debe existir la página pública de la calculadora",
  );
  const calc = HERRAMIENTAS.find((tool) => tool.id === "calculadora");
  assert.equal(calc?.href, "/herramientas/calculadora-interes-compuesto", "el catálogo enlaza a la página pública");
  assert.equal(calc?.free, true, "la calculadora sigue siendo de acceso libre");
  const panel = readSrc("components/CalculadoraInteresPanel.tsx");
  assert.ok(panel.includes("<CompoundCalculator"), "la página reutiliza la calculadora existente");
  assert.ok(panel.includes("l.simNote"), "la página conserva la nota de simulación");
  const sitemap = readSrc("app/sitemap.ts");
  assert.ok(sitemap.includes("/herramientas/calculadora-interes-compuesto"), "el sitemap lista la página pública");
});

test("el héroe sin tarjeta va en una sola columna (sin hueco a la derecha)", () => {
  const hero = readSrc("components/Hero.tsx");
  assert.ok(
    hero.includes('"relative grid grid-cols-1 items-start gap-8 lg:max-w-3xl"'),
    "sin children el héroe no reserva la segunda columna",
  );
  assert.ok(hero.includes("lg:grid-cols-2"), "con children se conserva la tarjeta a la derecha");
});

test("las claves nuevas de la home breve existen en es y en, sin promesas", () => {
  const banned = /ganar[aá]s|dinero seguro|rentabilidad garantizada|100\s?%/i;
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    for (const key of ["pillarEnterCta", "faqMoreLink"]) {
      const value = dict.landing[key];
      assert.ok(typeof value === "string" && value.trim() !== "", `falta landing.${key} en ${lang}`);
      assert.ok(!banned.test(value), `landing.${key} en ${lang} promete de más`);
    }
    assert.ok(dict.landing.pillarEnterCta.includes("{area}"), `pillarEnterCta en ${lang} lleva el área`);
    for (const key of ["calculadoraPageMetaTitle", "calculadoraPageMetaDesc", "calculadoraPageSubtitle", "calculadoraPageToolsCta"]) {
      const value = dict.herramientas[key];
      assert.ok(typeof value === "string" && value.trim() !== "", `falta herramientas.${key} en ${lang}`);
      assert.ok(!banned.test(value), `herramientas.${key} en ${lang} promete de más`);
    }
  }
});
