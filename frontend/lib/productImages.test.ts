import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  coverSlugs,
  productCover,
  productCoverSrcSet,
  DIPLOMADO_COVER,
  DIPLOMADO_COVER_MD,
  DIPLOMADO_COVER_SM,
} from "./productImages";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

// Portadas (2026-12-17): cada slug del mapa apunta a un archivo real
// en public/ (los binarios viajan como .b64 y se materializan en el
// prebuild, así que se acepta el .b64 como evidencia), el Diplomado
// usa su arte Canva en WebP, y los textos alternativos existen en
// español e inglés con el marcador {name}.
test("cada portada del mapa existe en public/", () => {
  const pub = join(process.cwd(), "public");
  for (const slug of coverSlugs()) {
    const src = productCover(slug);
    assert.ok(src, `portada para ${slug}`);
    const file = join(pub, src.replace(/^\//, ""));
    assert.ok(
      existsSync(file) || existsSync(`${file}.b64`),
      `${src} existe (o su .b64) para ${slug}`,
    );
  }
});

test("el Diplomado usa el arte Canva en WebP ligero", () => {
  assert.equal(productCover("diplomado-inteligencia-artificial"), DIPLOMADO_COVER);
  const b64 = readFileSync(join(process.cwd(), "public", "diplomado-cover.webp.b64"), "utf8");
  const bytes = Buffer.from(b64.replace(/\s/g, ""), "base64").length;
  assert.ok(bytes > 0 && bytes < 120_000, `WebP del Diplomado ligero (${bytes} bytes)`);
});

test("el Diplomado ofrece una variante 640 más ligera para móvil", () => {
  assert.equal(
    productCoverSrcSet("diplomado-inteligencia-artificial"),
    `${DIPLOMADO_COVER_SM} 640w, ${DIPLOMADO_COVER_MD} 960w, ${DIPLOMADO_COVER} 1200w`,
  );
  assert.equal(productCoverSrcSet("manual-de-claude"), undefined);
  const pub = join(process.cwd(), "public");
  const small = Buffer.from(
    readFileSync(join(pub, "diplomado-cover-640.webp.b64"), "utf8").replace(/\s/g, ""),
    "base64",
  ).length;
  const full = Buffer.from(
    readFileSync(join(pub, "diplomado-cover.webp.b64"), "utf8").replace(/\s/g, ""),
    "base64",
  ).length;
  assert.ok(small < full, `variante 640 (${small}) debe pesar menos que la completa (${full})`);
});

test("textos alternativos de portada en es/en con {name}", () => {
  for (const dict of [dictEs, dictEn]) {
    assert.ok(dict.tienda.coverAlt.includes("{name}"), "tienda.coverAlt");
    assert.ok(dict.academy.coverAlt.includes("{name}"), "academy.coverAlt");
    assert.ok(dict.diplomado.coverAlt.includes("{name}"), "diplomado.coverAlt");
  }
});

test("slug desconocido no inventa portada", () => {
  assert.equal(productCover("no-existe"), null);
});
