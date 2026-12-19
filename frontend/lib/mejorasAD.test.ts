// Tests de los lotes de mejora A–D (2026-12-16, orden de Rubén
// "Mejora la cripto web" tras el análisis de sus 5 observaciones):
// A navegación clara, B fondo humano + historia, C menos texto,
// D sección Aprende gratis. Sin harness de render: se verifica el
// cableado en el fuente y la integridad de datos, como homeBrief.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HERRAMIENTAS } from "./herramientas";
import { APRENDE_ROUTES } from "./aprende";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("A: menú de 5 ítems + Entrar único + CTA Crear cuenta gratis", () => {
  const nav = readSrc("components/PublicNav.tsx");
  const model = readSrc("lib/publicNav.ts");
  for (const href of ['"/"', '"/herramientas"', '"/aprende"', '"/tienda"', '"/planes"']) {
    assert.ok(model.includes(`href: ${href}`), `falta el ítem ${href} en el modelo`);
  }
  assert.ok(nav.includes("t.publicNav.enter"), "botón Entrar único");
  assert.ok(nav.includes("t.publicNav.createFree"), "CTA Crear cuenta gratis");
  assert.ok(model.includes('"/login?mode=register"'), "el CTA crea cuenta");
  // Las pestañas duplicadas ya no existen como ítems del menú.
  assert.ok(!nav.includes("t.publicNav.register"), "Registrarse ya no es pestaña");
  assert.ok(!nav.includes("t.publicNav.login"), "Login ya no es pestaña");
  assert.ok(!model.includes('"/recursos"'), "Recursos salió del menú principal");
  assert.ok(!model.includes('"/contacto"'), "Contacto salió del menú principal");
  const footer = readSrc("components/Footer.tsx");
  assert.ok(footer.includes('href="/contacto"'), "Contacto vive en el pie");
  assert.ok(footer.includes('href="/recursos"'), "Recursos vive en el pie");
});

test("B: fondo cálido, Detrás de GROW, metodología y dos caminos (narrativa 2026-12-16)", () => {
  const hero = readSrc("components/Hero.tsx");
  assert.ok(hero.includes("rgb(245_158_11/0.16)"), "luz cálida ámbar en el héroe");
  assert.ok(hero.includes("bgImage"), "arte de héroe de Canva integrado");
  const landing = readSrc("components/Landing.tsx");
  // Narrativa de ecosistema: Detrás de GROW con bio corta y enlace a
  // /fundador; la sección «para quién es/no es» salió de la home
  // (propuesta aceptada) y la metodología pasó a 4 pasos.
  assert.ok(landing.includes("l.founderTitle"), "sección Detrás de GROW");
  assert.ok(landing.includes("l.whoStory"), "historia real de Rubén");
  assert.ok(landing.includes('href="/sobre-el-fundador"'), "la home enlaza Sobre el fundador");
  assert.ok(!landing.includes("whoMethodTitle"), "recorte 2026-12-17: la metodología salió de la home");
  assert.ok(!landing.includes("forWhoYes") && !landing.includes("forWhoNo"), "para quién es/no ya no vive en la home");
  assert.ok(landing.includes('href="/aprende"'), "la home enlaza Aprende gratis");
  // Master 2026-12-18: los dos caminos se prueban con precio real
  // (Diplomado $49.99 pago único) y CTA de planes en la tarjeta
  // de plataforma, en vez de pastillas genéricas.
  assert.ok(landing.includes("l.academiaPriceLine") && landing.includes("l.priceStripCta"), "dos caminos de precio");
  assert.ok(landing.includes("l.academiaPathTitle") && landing.includes("l.platformPathTitle"), "Academia vs GROW Platform");
});

test("C: límites en acordeón, guía en acordeones, Recursos sin duplicar herramientas", () => {
  const tools = readSrc("components/HerramientasSection.tsx");
  assert.ok(tools.includes("h.limitToggle"), "el límite va en acordeón Ver límite");
  assert.ok(tools.includes("<details"), "acordeón nativo en tarjetas");
  const guide = readSrc("components/PlatformGuide.tsx");
  assert.ok(guide.includes("GuideAccordion"), "la guía usa acordeones por sección");
  const recursos = readSrc("components/RecursosSection.tsx");
  assert.ok(recursos.includes('c.kind !== "herramienta"'), "Recursos ya no repite el catálogo de herramientas");
  assert.ok(recursos.includes('href="/herramientas"'), "Recursos enlaza al catálogo en Herramientas");
  const planes = readSrc("components/PlanesPublic.tsx");
  assert.ok(planes.includes("p.compareToggle"), "la tabla comparativa va en acordeón");
});

test("D: Aprende gratis reúne solo contenido gratuito real, sin cuenta", () => {
  assert.equal(APRENDE_ROUTES.length, 3, "3 rutas cortas");
  const byId = new Map(HERRAMIENTAS.map((tool) => [tool.id, tool]));
  for (const route of APRENDE_ROUTES) {
    assert.ok(route.pieces.length >= 3 && route.pieces.length <= 4, `${route.id}: 3–4 piezas`);
    for (const piece of route.pieces) {
      if (piece.toolId) {
        const tool = byId.get(piece.toolId);
        assert.ok(tool, `${piece.toolId} existe en el catálogo`);
        assert.equal(tool.free, true, `${piece.toolId} es de acceso libre sin cuenta`);
      } else {
        assert.ok(piece.href && (piece.href.startsWith("/recursos")), "pieza de enlace a ruta real de Recursos");
      }
    }
  }
  assert.ok(existsSync(path.join(FRONTEND, "app/aprende/page.tsx")), "existe /aprende");
  const sitemap = readSrc("app/sitemap.ts");
  assert.ok(sitemap.includes("/aprende"), "el sitemap lista /aprende");
  const tienda = readSrc("components/TiendaStorefront.tsx");
  assert.ok(tienda.includes("t.landing.oneTimeTitle"), "Tienda presenta el pago único");
});

test("claves nuevas A–D en es y en, sin promesas de ingresos", () => {
  const banned = /ganar[aá]s|dinero seguro|rentabilidad garantizada|ingresos garantizados|100\s?%/i;
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    for (const key of ["learnFree", "enter", "createFree"] as const) {
      assert.ok(dict.publicNav[key].trim() !== "", `publicNav.${key} en ${lang}`);
    }
    for (const key of [
      "whoNameLine", "whoStory",
      "forWhoYesTitle", "forWhoNoTitle", "faqQ5", "faqA5", "faqQ6", "faqA6", "faqQ7", "faqA7",
      "learnCta", "twoPathsTitle", "oneTimeTitle", "oneTimeDesc", "monthlyTitle", "monthlyDesc",
    ] as const) {
      const value = dict.landing[key];
      assert.ok(typeof value === "string" && value.trim() !== "", `landing.${key} en ${lang}`);
      assert.ok(!banned.test(value), `landing.${key} en ${lang} promete de más`);
    }
    assert.ok(dict.herramientas.limitToggle.trim() !== "", `herramientas.limitToggle en ${lang}`);
    assert.ok(dict.planes.compareToggle.trim() !== "", `planes.compareToggle en ${lang}`);
    assert.ok(dict.recursos.toolsMovedTitle.trim() !== "", `recursos.toolsMovedTitle en ${lang}`);
    for (const route of APRENDE_ROUTES) {
      for (const key of [route.titleKey, route.descKey]) {
        assert.ok((dict.aprende as Record<string, string>)[key]?.trim() !== "", `aprende.${key} en ${lang}`);
      }
      for (const piece of route.pieces) {
        assert.ok((dict.aprende as Record<string, string>)[piece.learnKey]?.trim() !== "", `aprende.${piece.learnKey} en ${lang}`);
      }
    }
  }
});
