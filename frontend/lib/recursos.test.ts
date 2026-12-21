// Tests de Recursos (lib/recursos.ts, 2026-12-06). Se corre con el
// runner de Node: `npm test` en frontend (Node 24, sin dependencias:
// recursos.ts y los diccionarios son módulos TS erasables).
// Verifica: 4 problemas con herramienta real, catálogo de 42 entradas
// que enlaza SOLO a cosas reales (38 herramientas, calculadora,
// 3 rutas + 1 en preparación, 8 productos de pago con precios reales
// de los seeds de Tienda, Asistente + /contacto), matemática de la
// calculadora de publicidad con casos borde, y copy sin contenido de
// Ecuador, sin salud y sin promesas.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROBLEMAS,
  RECURSOS_CATALOGO,
  TIENDA_PRODUCTOS,
  calcularPublicidad,
  problemaById,
} from "./recursos";
import { HERRAMIENTAS } from "./herramientas";
import { ROADMAPS } from "./roadmaps";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(FRONTEND, "..");

// Una ruta existe si app/<ruta>/page.tsx existe; un segmento dinámico
// ([slug]) vale como comodín para un slug concreto.
function routeExists(routePath: string): boolean {
  const segments = routePath.split("/").filter(Boolean);
  let dir = path.join(FRONTEND, "app");
  for (const seg of segments) {
    const next = path.join(dir, seg);
    if (existsSync(next)) {
      dir = next;
      continue;
    }
    const dyn = readdirSync(dir).find((e) => e.startsWith("[") && e.endsWith("]"));
    if (!dyn) return false;
    dir = path.join(dir, dyn);
  }
  return existsSync(path.join(dir, "page.tsx"));
}

test("6 problemas, ids únicos, cada uno con herramienta o calculadora real", () => {
  assert.equal(PROBLEMAS.length, 6);
  assert.equal(new Set(PROBLEMAS.map((p) => p.id)).size, 6);
  const toolIds = new Set(HERRAMIENTAS.map((t) => t.id));
  for (const problem of PROBLEMAS) {
    assert.ok(
      problem.toolId === "calculadora-publicidad" || toolIds.has(problem.toolId),
      `${problem.id}: toolId ${problem.toolId} no es una herramienta real ni la calculadora`,
    );
    for (const [lang, dict] of [
      ["es", dictEs],
      ["en", dictEn],
    ] as const) {
      assert.ok(dict.recursos[problem.titleKey]?.trim(), `${problem.id}: falta recursos.${problem.titleKey} en ${lang}`);
      assert.ok(dict.recursos[problem.descKey]?.trim(), `${problem.id}: falta recursos.${problem.descKey} en ${lang}`);
    }
  }
  assert.equal(problemaById("publicidad")?.toolId, "calculadora-publicidad");
  assert.equal(problemaById("visitas")?.toolId, "copies");
  assert.equal(problemaById("tiempo")?.toolId, "tendencias");
  assert.equal(problemaById("dinero")?.toolId, "rentabilidad");
  assert.equal(problemaById("empresa")?.toolId, "empresaUsa");
  assert.equal(problemaById("financiamiento")?.toolId, "grantsUsa");
  assert.equal(problemaById("inexistente"), undefined);
});

test("catálogo: 54 entradas — 38 herramientas, 1 calculadora, 4 rutas, 9 productos, 2 de ayuda", () => {
  const byKind = (kind: string) => RECURSOS_CATALOGO.filter((c) => c.kind === kind);
  assert.equal(RECURSOS_CATALOGO.length, 54);
  assert.equal(byKind("herramienta").length, 38);
  assert.equal(byKind("calculadora").length, 1);
  assert.equal(byKind("ruta").length, 4);
  assert.equal(byKind("producto").length, 9);
  assert.equal(byKind("ayuda").length, 2);
  // Las 38 herramientas del catálogo son las 38 de HERRAMIENTAS, mismo href.
  assert.deepEqual(
    byKind("herramienta").map((c) => c.id),
    HERRAMIENTAS.map((t) => t.id),
  );
  assert.deepEqual(
    byKind("herramienta").map((c) => c.href),
    HERRAMIENTAS.map((t) => t.href),
  );
  // Rutas: las 3 reales con href, la 4ª en preparación sin href.
  const routes = byKind("ruta");
  assert.deepEqual(
    routes.map((c) => c.id),
    ROADMAPS.map((r) => r.slug),
  );
  assert.equal(routes.filter((c) => c.href).length, 3);
  assert.equal(routes.filter((c) => c.comingSoon).length, 1);
  assert.equal(routes.find((c) => c.comingSoon)?.id, "agentes-ia-mcp");
  assert.equal(routes.find((c) => c.comingSoon)?.href, null);
  // Ayuda: Asistente sin href (abre el chat flotante) y /contacto.
  assert.deepEqual(
    byKind("ayuda").map((c) => c.id),
    ["asistente", "contacto"],
  );
  assert.equal(byKind("ayuda").find((c) => c.id === "asistente")?.action, "asistente");
  assert.equal(byKind("ayuda").find((c) => c.id === "contacto")?.href, "/contacto");
  // Sin ids repetidos dentro de cada tipo.
  for (const kind of ["herramienta", "calculadora", "ruta", "producto", "ayuda"]) {
    const ids = byKind(kind).map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, `ids repetidos en ${kind}`);
  }
});

test("cada href del catálogo existe en el árbol; las anclas existen", () => {
  // Ficheros donde viven los ids de ancla de /estudiar y /crear (mismo
  // patrón que lib/herramientas.test.ts) + el ancla de la calculadora,
  // que vive en RecursosSection.tsx.
  const anchorFiles = [
    "app/estudiar/page.tsx",
    "components/ClasesHerramientas.tsx",
    "components/CrearPanel.tsx",
  ].map((rel) => readFileSync(path.join(FRONTEND, rel), "utf8"));
  const recursosSectionSrc = readFileSync(
    path.join(FRONTEND, "components/RecursosSection.tsx"),
    "utf8",
  );
  for (const card of RECURSOS_CATALOGO) {
    if (!card.href) {
      assert.ok(
        card.comingSoon || card.action === "asistente",
        `${card.kind}/${card.id}: sin href y sin motivo (comingSoon o acción)`,
      );
      continue;
    }
    const [rawPath, hash] = card.href.split("#");
    assert.ok(routeExists(rawPath), `${card.kind}/${card.id}: ruta ${card.href} sin página`);
    if (hash) {
      if (rawPath === "/recursos") {
        assert.ok(
          recursosSectionSrc.includes(`id="${hash}"`),
          `${card.id}: ancla #${hash} no encontrada en RecursosSection.tsx`,
        );
      } else {
        const pageSrc = readFileSync(
          path.join(FRONTEND, rawPath === "/" ? "app/page.tsx" : `app${rawPath}/page.tsx`),
          "utf8",
        );
        const found =
          pageSrc.includes(`id="${hash}"`) || anchorFiles.some((src) => src.includes(`id="${hash}"`));
        assert.ok(found, `${card.kind}/${card.id}: ancla #${hash} no encontrada en ${card.href}`);
      }
    }
  }
});

test("los 9 productos de pago coinciden con los seeds de Tienda (slug y precio)", () => {
  // SEED_PRODUCTS en backend/app/api/tienda.py: tuplas (slug, nombre,
  // descripción, tipo, precio_cents, ...). Solo los de tipo producto.
  // El Diplomado (2026-12-14) deriva su precio de DIPLOMADO_PRICE_USD
  // en academy.py (un solo lugar): la expresión se resuelve aquí.
  const seedsSrc = readFileSync(path.join(REPO, "backend/app/api/tienda.py"), "utf8");
  const academySrc = readFileSync(path.join(REPO, "backend/app/api/academy.py"), "utf8");
  const diplomadoUsd = /DIPLOMADO_PRICE_USD = "([0-9.]+)"/.exec(academySrc)?.[1];
  assert.ok(diplomadoUsd, "DIPLOMADO_PRICE_USD debe existir en academy.py");
  const seedProducts: { slug: string; priceCents: number }[] = [];
  const re = /\(\s*\n\s*"([a-z0-9-]+)",\s*\n\s*"[^"]*",\s*\n\s*"[^"]*",\s*\n\s*"(producto|servicio)",\s*(\d+|None|int\(Decimal\(DIPLOMADO_PRICE_USD\) \* 100\)),/g;
  for (const m of seedsSrc.matchAll(re)) {
    if (m[2] === "producto" && m[3] !== "None") {
      const cents = m[3].startsWith("int(") ? Math.round(Number(diplomadoUsd) * 100) : Number(m[3]);
      seedProducts.push({ slug: m[1], priceCents: cents });
    }
  }
  assert.equal(seedProducts.length, 9, `los seeds deben tener 9 productos, tienen ${seedProducts.length}`);
  assert.deepEqual(
    TIENDA_PRODUCTOS.map((p) => ({ slug: p.slug, priceCents: p.priceCents })),
    seedProducts,
    "los 9 productos del catálogo deben coincidir con los seeds (slug y precio)",
  );
  // Precios reales: 6 guías $19.99, Pack $59.99, Academia $400,
  // Diplomado de IA $49.99.
  assert.deepEqual(
    TIENDA_PRODUCTOS.map((p) => p.priceCents),
    [1999, 1999, 1999, 1999, 1999, 1999, 5999, 40000, 4999],
  );
  for (const producto of TIENDA_PRODUCTOS) {
    const card = RECURSOS_CATALOGO.find((c) => c.kind === "producto" && c.id === producto.slug);
    assert.ok(card, `falta la tarjeta del producto ${producto.slug}`);
    assert.equal(card?.href, `/tienda/${producto.slug}`);
    assert.equal(card?.priceCents, producto.priceCents);
    for (const [lang, dict] of [
      ["es", dictEs],
      ["en", dictEn],
    ] as const) {
      assert.ok(dict.recursos[producto.descKey]?.trim(), `${producto.slug}: falta recursos.${producto.descKey} en ${lang}`);
    }
  }
});

test("calculadora de publicidad: matemática básica", () => {
  // Precio 100, costo 40, presupuesto 200, $2 por mensaje:
  // margen 60, 100 mensajes, 4 ventas para cubrir, ganancia 100×60−200.
  assert.deepEqual(calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 200, costoPorMensaje: 2 }), {
    margenPorVenta: 60,
    mensajesEstimados: 100,
    ventasNecesarias: 4,
    gananciaNetaEstimada: 5800,
  });
  // Presupuesto 0: 0 mensajes, 0 ventas, ganancia 0.
  assert.deepEqual(calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 0, costoPorMensaje: 2 }), {
    margenPorVenta: 60,
    mensajesEstimados: 0,
    ventasNecesarias: 0,
    gananciaNetaEstimada: 0,
  });
  // División exacta: presupuesto 120, margen 60 → 2 ventas justas.
  const exacto = calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 120, costoPorMensaje: 2 });
  assert.equal(exacto.ventasNecesarias, 2);
  // Mensajes enteros hacia abajo: 100 / 3 = 33 mensajes.
  const fraccion = calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 100, costoPorMensaje: 3 });
  assert.equal(fraccion.mensajesEstimados, 33);
  assert.equal(fraccion.gananciaNetaEstimada, 33 * 60 - 100);
  // Decimales con redondeo a centavos: 19.99 − 5.50 = 14.49.
  const decimales = calcularPublicidad({ precioVenta: 19.99, costoUnidad: 5.5, presupuesto: 50, costoPorMensaje: 1 });
  assert.equal(decimales.margenPorVenta, 14.49);
});

test("calculadora de publicidad: casos borde", () => {
  const nulo = {
    margenPorVenta: null,
    mensajesEstimados: null,
    ventasNecesarias: null,
    gananciaNetaEstimada: null,
  };
  // Costo por mensaje 0: división entre cero → todo null.
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 200, costoPorMensaje: 0 }),
    nulo,
  );
  // Precio 0: no hay venta que valga → todo null.
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 0, costoUnidad: 0, presupuesto: 200, costoPorMensaje: 2 }),
    nulo,
  );
  // Negativos: cualquier entrada negativa → todo null.
  assert.deepEqual(
    calcularPublicidad({ precioVenta: -10, costoUnidad: 40, presupuesto: 200, costoPorMensaje: 2 }),
    nulo,
  );
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 100, costoUnidad: -5, presupuesto: 200, costoPorMensaje: 2 }),
    nulo,
  );
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: -200, costoPorMensaje: 2 }),
    nulo,
  );
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: 200, costoPorMensaje: -2 }),
    nulo,
  );
  // NaN / infinito → todo null.
  assert.deepEqual(
    calcularPublicidad({ precioVenta: Number.NaN, costoUnidad: 40, presupuesto: 200, costoPorMensaje: 2 }),
    nulo,
  );
  assert.deepEqual(
    calcularPublicidad({ precioVenta: 100, costoUnidad: 40, presupuesto: Number.POSITIVE_INFINITY, costoPorMensaje: 2 }),
    nulo,
  );
  // Sin margen (precio = costo): mensajes se calculan, ventas null,
  // ganancia = −presupuesto (cada mensaje cuesta sin dejar nada).
  assert.deepEqual(calcularPublicidad({ precioVenta: 50, costoUnidad: 50, presupuesto: 200, costoPorMensaje: 2 }), {
    margenPorVenta: 0,
    mensajesEstimados: 100,
    ventasNecesarias: null,
    gananciaNetaEstimada: -200,
  });
  // Margen negativo (costo mayor que precio): ventas null, ganancia
  // negativa (cada venta pierde dinero además del presupuesto).
  const negativo = calcularPublicidad({ precioVenta: 30, costoUnidad: 40, presupuesto: 100, costoPorMensaje: 2 });
  assert.equal(negativo.margenPorVenta, -10);
  assert.equal(negativo.ventasNecesarias, null);
  assert.equal(negativo.gananciaNetaEstimada, 50 * -10 - 100);
  // Costo por unidad 0: margen = precio completo.
  const sinCosto = calcularPublicidad({ precioVenta: 80, costoUnidad: 0, presupuesto: 160, costoPorMensaje: 4 });
  assert.equal(sinCosto.margenPorVenta, 80);
  assert.equal(sinCosto.ventasNecesarias, 2);
});

test("copy de recursos: sin Ecuador, sin salud, sin promesas, sin literales del origen, ES y EN", () => {
  const banned = /ecuador|iess|décimo|acess|clínica|consultorio/i;
  const promises = /ganar[aá]s|dinero seguro|rentabilidad garantizada|100\s?%/i;
  // Originalidad frente al sitio origen (auditoría Agente 3, O-1/O-2/O-3):
  // el picker, el panel guiado y el paso de llamada no reproducen los
  // literales del sitio de Erick García Sosa.
  const sourceLiterals =
    /qué necesitas resolver hoy|tu camino|agendar una llamada|agenda una llamada|agendamos una llamada|what do you need to solve today|your path|book a call/i;
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    for (const [key, value] of Object.entries(dict.recursos)) {
      assert.ok(typeof value === "string" && value.trim() !== "", `recursos.${key} falta o está vacía en ${lang}`);
      assert.ok(!banned.test(value), `recursos.${key} en ${lang} menciona Ecuador/salud: ${value}`);
      assert.ok(!promises.test(value), `recursos.${key} en ${lang} promete ganancias: ${value}`);
      assert.ok(!sourceLiterals.test(value), `recursos.${key} en ${lang} reproduce un literal del sitio origen: ${value}`);
    }
  }
  // publicNav.resources existe en ambos idiomas.
  for (const [lang, dict] of [
    ["es", dictEs],
    ["en", dictEn],
  ] as const) {
    assert.ok(dict.publicNav.resources?.trim(), `publicNav.resources falta en ${lang}`);
  }
  assert.equal(dictEs.publicNav.resources, "Recursos");
  assert.equal(dictEn.publicNav.resources, "Resources");
});

test("cableado: PublicNav, sitemap, sección y persistencia del camino", () => {
  const navSrc = readFileSync(path.join(FRONTEND, "components/PublicNav.tsx"), "utf8");
  // Lote A (2026-12-16): Recursos salió del menú principal (5 ítems);
  // vive en el pie y Aprende gratis ocupa su lugar en el menú (el
  // modelo puro vive en lib/publicNav.ts).
  const navModel = readFileSync(path.join(FRONTEND, "lib/publicNav.ts"), "utf8");
  assert.ok(navModel.includes('{ key: "learn", href: "/aprende" }'), "el modelo debe tener el ítem Aprende gratis tras Herramientas");
  assert.ok(!navModel.includes('"/recursos"'), "Recursos ya no es ítem del menú principal");
  const footerSrc = readFileSync(path.join(FRONTEND, "components/Footer.tsx"), "utf8");
  assert.ok(footerSrc.includes('href="/recursos"'), "Recursos vive en el pie de página");
  const sitemapSrc = readFileSync(path.join(FRONTEND, "app/sitemap.ts"), "utf8");
  assert.ok(sitemapSrc.includes("`${base}/recursos`"), "sitemap debe listar /recursos");
  assert.ok(sitemapSrc.includes('priority: 0.9'), "sitemap /recursos debe tener prioridad 0.9");
  const sectionSrc = readFileSync(path.join(FRONTEND, "components/RecursosSection.tsx"), "utf8");
  assert.ok(sectionSrc.includes('id="calculadora-publicidad"'), "la calculadora debe tener el ancla #calculadora-publicidad");
  assert.ok(sectionSrc.includes("RECURSOS_CAMINO_KEY"), "la sección debe usar la clave de persistencia del camino");
  assert.ok(sectionSrc.includes("OPEN_ASISTENTE_EVENT"), "la sección debe abrir el Asistente con el evento");
  assert.ok(sectionSrc.includes("gbp-recursos-camino-v1") || sectionSrc.includes("RECURSOS_CAMINO_KEY"), "la clave debe ser gbp-recursos-camino-v1");
  const libSrc = readFileSync(path.join(FRONTEND, "lib/recursos.ts"), "utf8");
  assert.ok(libSrc.includes('"gbp-recursos-camino-v1"'), "lib/recursos.ts debe definir la clave gbp-recursos-camino-v1");
  assert.ok(existsSync(path.join(FRONTEND, "app/recursos/page.tsx")), "falta app/recursos/page.tsx");
});
