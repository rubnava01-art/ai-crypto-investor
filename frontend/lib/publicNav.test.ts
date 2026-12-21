// Tests de la navegación pública (Lote A, 2026-12-16): menú de
// 5 ítems con destinos distintos (Aprende gratis sumado en el Lote D), un solo botón Entrar, CTA Crear
// cuenta gratis, Contacto fuera del menú (en el pie) y paridad i18n
// de las etiquetas. Sin harness de render en este repo: lógica pura
// de lib/publicNav.ts + cableado en el fuente, como rootWelcome.test.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LOGIN_HREF,
  PUBLIC_MENU_ITEMS,
  REGISTER_HREF,
  accessState,
  isPublicMenuActive,
} from "./publicNav";
import { dictEs } from "./i18n/es";
import { dictEn } from "./i18n/en";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(path.join(FRONTEND, rel), "utf8");

test("el menú público tiene exactamente 5 ítems: Inicio, Herramientas, Aprende gratis, Tienda, Planes", () => {
  assert.deepEqual(
    PUBLIC_MENU_ITEMS.map((i) => i.key),
    ["home", "tools", "learn", "store", "plans"],
  );
  assert.deepEqual(
    PUBLIC_MENU_ITEMS.map((i) => i.href),
    ["/", "/herramientas", "/aprende", "/tienda", "/planes"],
  );
});

test("cada enlace del visitante lleva a un destino distinto", () => {
  const hrefs = [...PUBLIC_MENU_ITEMS.map((i) => i.href), LOGIN_HREF, REGISTER_HREF];
  assert.equal(new Set(hrefs).size, hrefs.length, `hrefs repetidos en ${hrefs.join(", ")}`);
  assert.equal(LOGIN_HREF, "/login");
  assert.equal(REGISTER_HREF, "/login?mode=register");
});

test("Contacto y Recursos ya no son ítems del menú", () => {
  const hrefs = PUBLIC_MENU_ITEMS.map((i) => i.href);
  assert.ok(!hrefs.includes("/contacto"), "Contacto debe salir del menú");
  assert.ok(!hrefs.includes("/recursos"), "Recursos debe salir del menú");
  const nav = readSrc("components/PublicNav.tsx");
  assert.ok(!nav.includes('"/contacto"'), "PublicNav no debe enlazar Contacto");
  assert.ok(!nav.includes('"/recursos"'), "PublicNav no debe enlazar Recursos");
});

test("el ítem activo sigue la ruta, incluidas subpáginas de Herramientas y Tienda", () => {
  assert.equal(isPublicMenuActive("home", "/"), true);
  assert.equal(isPublicMenuActive("home", "/planes"), false);
  assert.equal(isPublicMenuActive("tools", "/herramientas"), true);
  assert.equal(isPublicMenuActive("tools", "/herramientas/asesor-podcast"), true);
  assert.equal(isPublicMenuActive("learn", "/aprende"), true);
  assert.equal(isPublicMenuActive("store", "/tienda"), true);
  assert.equal(isPublicMenuActive("store", "/tienda/diplomado-inteligencia-artificial"), true);
  assert.equal(isPublicMenuActive("plans", "/planes"), true);
  assert.equal(isPublicMenuActive("plans", "/login"), false);
  assert.equal(isPublicMenuActive("home", null), false);
  // En /login ningún ítem del menú se marca: marca el acceso.
  for (const item of PUBLIC_MENU_ITEMS) {
    assert.equal(isPublicMenuActive(item.key, "/login"), false, item.key);
  }
});

test("en /login se marca Entrar o el CTA según el modo, y fuera no se marca nada", () => {
  assert.equal(accessState("/login", false), "login");
  assert.equal(accessState("/login", true), "register");
  assert.equal(accessState("/", true), null);
  assert.equal(accessState(null, false), null);
});

test("PublicNav pinta el modelo: Entrar, CTA destacado y un solo acceso con sesión", () => {
  const nav = readSrc("components/PublicNav.tsx");
  assert.ok(nav.includes("PUBLIC_MENU_ITEMS.map"), "el menú se pinta desde el modelo");
  assert.ok(nav.includes("href={LOGIN_HREF}"), "Entrar lleva a /login");
  assert.ok(nav.includes("href={REGISTER_HREF}"), "el CTA lleva a registro");
  assert.ok(nav.includes("t.publicNav.enter"), "botón Entrar con su etiqueta");
  assert.ok(nav.includes("t.publicNav.createFree"), "CTA Crear cuenta gratis con su etiqueta");
  assert.ok(
    nav.includes("fintech-btn-primary"),
    "el CTA usa el botón primario destacado, no una pestaña más",
  );
  assert.ok(nav.includes("t.publicNav.enterPlatform"), "con sesión: Entrar a la plataforma");
  assert.ok(
    !nav.includes("t.publicNav.register") && !nav.includes("t.publicNav.login"),
    "ya no hay pestañas Registrarse/Login",
  );
  // Móvil 390px (pulido 2026-12-21, auditoría S-1): una sola fila con
  // botón hamburguesa; el menú vive en un panel desplegable con
  // objetivos de 44px, sin la fila recortada "Tien…" ni scroll de página.
  assert.ok(nav.includes("flex-wrap"), "la cabecera envuelve en móvil");
  assert.ok(nav.includes("aria-expanded={menuOpen}"), "botón de menú móvil con estado");
  assert.ok(nav.includes("t.publicNav.menuOpen"), "etiqueta localizada del botón de menú");
  assert.ok(nav.includes("hidden min-w-0 items-center gap-1 sm:flex"), "el nav de escritorio no ocupa filas en móvil");
  assert.ok(nav.includes("min-h-[44px]"), "objetivos táctiles de 44px");
});

test("Contacto queda en el pie de página", () => {
  const footer = readSrc("components/Footer.tsx");
  assert.ok(footer.includes('href="/contacto"'), "el pie enlaza a /contacto");
  assert.ok(footer.includes("t.publicNav.contact"), "con la etiqueta Contacto localizada");
});

test("paridad i18n de etiquetas de navegación es/en", () => {
  assert.deepEqual(
    Object.keys(dictEs.publicNav).sort(),
    Object.keys(dictEn.publicNav).sort(),
    "publicNav debe tener las mismas claves en es y en",
  );
  for (const key of ["home", "tools", "store", "plans", "contact", "enter", "createFree", "enterPlatform"]) {
    assert.ok(dictEs.publicNav[key]?.trim(), `es.publicNav.${key} vacío`);
    assert.ok(dictEn.publicNav[key]?.trim(), `en.publicNav.${key} vacío`);
  }
  assert.equal(dictEs.publicNav.enter, "Entrar");
  assert.equal(dictEs.publicNav.createFree, "Crear cuenta gratis");
  assert.equal(dictEs.publicNav.store, "Tienda");
  assert.equal(dictEn.publicNav.createFree, "Create free account");
});
