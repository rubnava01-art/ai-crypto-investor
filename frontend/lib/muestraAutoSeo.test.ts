// Tests muestra sin teclear código + SEO compartir (2026-12-22):
// auto-desbloqueo con ?code= validado en servidor, shareMetadata
// propio en muestra/mapa-calor/verificar, enlaces internos con
// código y sitemap sin /login con fecha fija.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shareMetadata, SITE_URL } from "./seo";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("shareMetadata: canonical/OG/Twitter propios con imagen del Diplomado", () => {
  const m = shareMetadata({
    title: "T",
    description: "D",
    path: "/estudiar/diplomado/muestra",
    image: "/diplomado-og.jpg",
    imageAlt: "Diplomado de Inteligencia Artificial — Grow Business Platform",
  });
  const url = `${SITE_URL}/estudiar/diplomado/muestra`;
  assert.deepEqual(m.alternates?.canonical, url);
  const og = m.openGraph as { url?: string; images?: { url: string }[] };
  assert.equal(og.url, url);
  assert.equal(og.images?.[0]?.url, "/diplomado-og.jpg");
  const tw = m.twitter as { images?: string[] };
  assert.deepEqual(tw.images, ["/diplomado-og.jpg"]);
});

test("muestra: ?code= se lee de window y se valida en servidor al montar", () => {
  const panel = readSrc("components/MuestraDiplomadoPanel.tsx");
  assert.ok(panel.includes("window.location.search"), "lee ?code= sin useSearchParams/Suspense");
  assert.ok(panel.includes('.get("code")'), "parámetro code");
  assert.ok(panel.includes("api.desbloquearMuestraDiplomado"), "validación en servidor");
  assert.ok(!panel.includes("MUESTRA2026"), "el cliente nunca conoce ni compara el código válido");
  assert.ok(panel.includes("verificandoAuto"), "estado verificando sin parpadear el formulario");
  assert.ok(panel.includes("d.muestraDesbloqueando"), "texto «Verificando código…» i18n");
  assert.ok(panel.includes('aria-live="polite"'), "aria-live en verificando y en el éxito");
  assert.ok(panel.includes("intentoAutoRef"), "un solo intento automático por montaje");
  // Inválido/límite/red: mismo error suave que el envío manual.
  assert.ok(panel.includes("d.muestraErrorCodigo"));
  assert.ok(panel.includes("d.muestraErrorLimite"));
  assert.ok(panel.includes("d.muestraErrorRed"));
});

test("SEO: muestra, mapa-calor y verificar usan shareMetadata con su ruta", () => {
  const muestra = readSrc("app/estudiar/diplomado/muestra/page.tsx");
  assert.ok(muestra.includes("shareMetadata({"));
  assert.ok(muestra.includes('path: "/estudiar/diplomado/muestra"'));
  assert.ok(muestra.includes('image: "/diplomado-og.jpg"'));
  assert.ok(existsSync(path.join(FRONTEND, "public/diplomado-og.jpg")));

  const mapa = readSrc("app/herramientas/mapa-calor-publicitario/page.tsx");
  assert.ok(mapa.includes("shareMetadata({"));
  assert.ok(mapa.includes('path: "/herramientas/mapa-calor-publicitario"'));

  const verificar = readSrc("app/verificar/page.tsx");
  assert.ok(verificar.includes("shareMetadata({"));
  assert.ok(verificar.includes('path: "/verificar"'));
});

test("enlaces internos a la muestra llevan ?code=MUESTRA2026", () => {
  for (const rel of ["components/DiplomadoPanel.tsx", "components/TiendaDetail.tsx"]) {
    const src = readSrc(rel);
    assert.ok(
      src.includes('href="/estudiar/diplomado/muestra?code=MUESTRA2026"'),
      `${rel} enlaza con código para auto-desbloquear`,
    );
    assert.ok(!src.includes('href="/estudiar/diplomado/muestra"'), `${rel} sin enlace pelado`);
  }
});

test("sitemap: herramientas públicas completas, sin /login, fecha fija", () => {
  const sitemap = readSrc("app/sitemap.ts");
  for (const slug of [
    "mapa-calor-publicitario",
    "asesor-podcast",
    "contador-redes",
    "descuento",
    "precio-venta",
    "punto-equilibrio",
    "whatsapp",
    "calculadora-empresa-usa",
    "verificador-grants-usa",
    "calculadora-interes-compuesto",
    "envios",
  ]) {
    assert.ok(
      existsSync(path.join(FRONTEND, `app/herramientas/${slug}/page.tsx`)),
      `existe página pública ${slug}`,
    );
    assert.ok(sitemap.includes(`/herramientas/${slug}`), `sitemap lista ${slug}`);
  }
  assert.ok(!sitemap.includes("${base}/login"), "/login fuera (declara noindex)");
  assert.ok(sitemap.includes('const lastModified = "2026-12-22"'), "fecha fija real");
  assert.ok(!sitemap.includes("lastModified: new Date()"), "sin frescura fingida diaria");
});

test("JSON-LD Course honesto en muestra y ficha Tienda del Diplomado", () => {
  const muestra = readSrc("app/estudiar/diplomado/muestra/page.tsx");
  const ficha = readSrc("app/tienda/[slug]/page.tsx");
  for (const [rel, src] of [
    ["muestra", muestra],
    ["ficha", ficha],
  ] as const) {
    assert.ok(src.includes('"@type": "Course"'), `${rel}: Course`);
    assert.ok(src.includes('name: "Diplomado de Inteligencia Artificial"'), `${rel}: nombre real`);
    assert.ok(src.includes('name: "Grow Business Platform"'), `${rel}: provider real`);
    assert.ok(src.includes("6 módulos y 24 lecciones"), `${rel}: temario real`);
    assert.ok(
      src.includes("certificado de finalización verificable con QR"),
      `${rel}: certificado verificable`,
    );
    assert.ok(
      src.includes("No es un título acreditado ni promete empleo o ingresos"),
      `${rel}: sin promesas falsas`,
    );
    assert.ok(!src.includes("aggregateRating:"), `${rel}: sin rating inventado`);
    assert.ok(!src.includes('"@type": "Review"'), `${rel}: sin reseñas inventadas`);
    assert.ok(src.includes('type="application/ld+json"'), `${rel}: script JSON-LD`);
  }
  // Muestra: URL canónica propia, aclara que es muestra sin
  // certificado y oferta $49.99 USD (el precio visible en su CTA).
  assert.ok(muestra.includes("url: `${SITE_URL}/estudiar/diplomado/muestra`"));
  assert.ok(muestra.includes("Muestra gratuita del Módulo 1 (1 de 6 módulos, sin certificado)"));
  assert.ok(muestra.includes('price: "49.99"'));
  assert.ok(muestra.includes('priceCurrency: "USD"'));
  // Ficha: solo slug Diplomado, URL canónica de la ficha y precio
  // derivado del price_cents visible (semilla 4999 = $49.99), nunca
  // un precio fijo que pueda divergir de la ficha.
  assert.ok(ficha.includes('product.slug === "diplomado-inteligencia-artificial"'));
  assert.ok(ficha.includes("url: `${SITE_URL}/tienda/diplomado-inteligencia-artificial`"));
  assert.ok(ficha.includes("price: (product.price_cents / 100).toFixed(2)"));
  assert.ok(ficha.includes("priceCurrency: product.currency"));
  assert.ok(!ficha.includes('price: "49.99"'), "ficha sin precio fijo en el schema");
});

test("sin FAQPage en asesoria-deudas ni grants-usa: no hay FAQ visible", () => {
  // Revisado 2026-12-22: deudas muestra calculadora + guía numerada y
  // grants fichas/calendario/lista anti-estafa; ninguna muestra
  // preguntas y respuestas, así que declarar FAQPage sería inventar
  // contenido invisible. Las SeoFaq del pack viven en /herramientas.
  for (const rel of [
    "app/herramientas/asesoria-deudas/page.tsx",
    "app/herramientas/grants-usa/page.tsx",
  ]) {
    assert.ok(!readSrc(rel).includes("FAQPage"), `${rel} sin FAQPage invisible`);
  }
});
