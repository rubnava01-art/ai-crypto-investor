// Modelo de navegación pública (Lote A, 2026-12-16, commit 6272840;
// ítem «Aprende gratis» sumado en el Lote D): menú claro de 5 ítems —
// Inicio, Herramientas, Aprende gratis, Tienda, Planes — más un solo
// botón de acceso «Entrar» (/login) y el CTA destacado «Crear cuenta
// gratis» (/login?mode=register). Contacto sale del menú y queda en
// el pie; Recursos también vive en el pie. Lógica pura y testeable:
// PublicNav.tsx solo pinta este modelo.

export type PublicMenuKey = "home" | "tools" | "learn" | "store" | "plans";

export type PublicMenuItem = {
  key: PublicMenuKey;
  href: string;
};

/** Ítems del menú público, en orden de lectura. Cada href es un
 * destino distinto: ningún ítem repite página. */
export const PUBLIC_MENU_ITEMS: PublicMenuItem[] = [
  { key: "home", href: "/" },
  { key: "tools", href: "/herramientas" },
  { key: "learn", href: "/aprende" },
  { key: "store", href: "/tienda" },
  { key: "plans", href: "/planes" },
];

/** Único botón de acceso para visitantes: la página de login. */
export const LOGIN_HREF = "/login";

/** CTA destacado de registro: la misma página de login con el modo
 * registro preseleccionado. Es un botón, no una pestaña más. */
export const REGISTER_HREF = "/login?mode=register";

/** ¿Está activo este ítem del menú en la ruta actual? Herramientas y
 * Tienda también se marcan en sus subpáginas (/herramientas/...,
 * /tienda/...); Inicio solo en la raíz exacta. */
export function isPublicMenuActive(key: PublicMenuKey, pathname: string | null): boolean {
  if (!pathname) return false;
  switch (key) {
    case "home":
      return pathname === "/";
    case "tools":
      return pathname === "/herramientas" || pathname.startsWith("/herramientas/");
    case "learn":
      return pathname === "/aprende";
    case "store":
      return pathname === "/tienda" || pathname.startsWith("/tienda/");
    case "plans":
      return pathname === "/planes";
  }
}

/** Estado del acceso en /login: «login» marca el botón Entrar,
 * «register» marca el CTA Crear cuenta gratis, null fuera de /login. */
export function accessState(
  pathname: string | null,
  registerMode: boolean,
): "login" | "register" | null {
  if (pathname !== "/login") return null;
  return registerMode ? "register" : "login";
}
