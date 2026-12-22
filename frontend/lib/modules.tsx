// Datos de módulos de la plataforma (extraídos de ModuleNav el
// 2026-12-15, optimización del inicio): la Landing pública solo
// necesita estos datos para listar los módulos reales, y antes los
// importaba desde components/ModuleNav.tsx, lo que arrastraba el
// componente de navegación autenticado (y el barril completo del
// cliente API) al First Load JS de `/`. Aquí no hay fetch: solo el
// icono presentacional y datos/derivaciones puras. ModuleNav
// re-exporta estos nombres para no tocar los imports existentes.
import type { NavKey } from "./i18n/types";

/** Small professional stroke icons (currentColor, 16px) — no emoji, no images. */
export function Icon({ d, children }: { d?: string; children?: React.ReactNode }) {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d ? <path d={d} /> : children}
    </svg>
  );
}

export const MODULES = [
  {
    href: "/inicio",
    label: "Inicio",
    hint: "Noticias y comentarios",
    icon: <Icon d="M3 12l9-9 9 9M5 10v10h14V10M9 20v-6h6v6" />,
  },
  {
    href: "/",
    label: "Invertir",
    hint: "Trading y mercados",
    icon: <Icon d="M3 17l6-6 4 4 8-8" />,
  },
  {
    href: "/estudiar",
    label: "Estudiar",
    hint: "Academia",
    icon: <Icon d="M2 5h6a4 4 0 0 1 4 4v15H6a4 4 0 0 1-4-4V5zM22 5h-6a4 4 0 0 0-4 4v15h6a4 4 0 0 0 4-4V5z" />,
  },
  {
    // Herramientas (2026-12-20): el catálogo público /herramientas
    // entra al menú logueado. Antes no tenía clave de módulo: un admin
    // dentro del panel no tenía camino de menú al Mapa de calor ni a
    // las demás herramientas gratuitas (solo tecleando la URL).
    href: "/herramientas",
    label: "Herramientas",
    hint: "39 herramientas gratis",
    icon: (
      <Icon>
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </Icon>
    ),
  },
  {
    href: "/crear",
    label: "Crear",
    hint: "Forge y tendencias",
    icon: <Icon d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />,
  },
  {
    href: "/analizador",
    label: "Analizador IA",
    hint: "¿Contenido creado con IA?",
    icon: <Icon d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" />,
  },
  {
    href: "/crm",
    label: "Gestor de Clientes",
    hint: "Contactos y clientes",
    icon: (
      <Icon>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </Icon>
    ),
  },
  {
    href: "/referidos",
    label: "Referidos",
    hint: "Campañas con recompensas",
    icon: (
      <Icon>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
      </Icon>
    ),
  },
  {
    href: "/business",
    label: "Business",
    hint: "Marketing y administración",
    icon: <Icon d="M20 7H4a2 2 0 0 1 0-4h16a2 2 0 0 1 0 4zM4 7v13h16V7M9 7v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />,
  },
  {
    href: "/espacio",
    label: "Espacio",
    hint: "Espacio de calma",
    icon: <Icon d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />,
  },
  {
    href: "/facturas",
    label: "Facturas",
    hint: "Facturas y materiales",
    icon: <Icon d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2H4zM8 7h8M8 11h8" />,
  },
  {
    href: "/correos",
    label: "Correos",
    hint: "Plantillas y registro",
    icon: <Icon d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6" />,
  },
  {
    href: "/chat",
    label: "Chat",
    hint: "Chat en vivo",
    icon: <Icon d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z" />,
  },
  {
    // M-1 (2026-11-26, Asistente práctico): entrada "Asistente" en el
    // menú principal. El backend ya la incluye en `modulos` para admin,
    // prueba e invitado (perfiles.py: MODULOS_TODOS/PRUEBA/INVITADO),
    // no para el cliente vinculado; el menú solo la muestra si el
    // perfil la trae, como el resto de módulos.
    href: "/asistente",
    label: "Asistente",
    hint: "Pregunta y pide acciones",
    icon: <Icon d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />,
  },
  {
    href: "/recomendaciones",
    label: "Recomendaciones",
    hint: "Cursos y herramientas",
    icon: <Icon d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z" />,
  },
  {
    href: "/desarrollo",
    label: "Desarrollo digital",
    hint: "Adaptación digital para empresas",
    icon: <Icon d="M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17M9 21v-4h6v4M9 10h.01M15 10h.01M12 7v0" />,
  },
  {
    href: "/talento",
    label: "Talento humano",
    hint: "Tu equipo",
    icon: (
      <Icon>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </Icon>
    ),
  },
  {
    href: "/riesgos",
    label: "Gestión de Riesgos",
    hint: "Riesgos y controles",
    icon: (
      <Icon>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M12 8v4M12 16h.01" />
      </Icon>
    ),
  },
  {
    href: "/planillas",
    label: "Planillas",
    hint: "Pagos y registros del equipo",
    icon: (
      <Icon>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M9 13h6M9 17h4" />
      </Icon>
    ),
  },
  {
    href: "/analisis",
    label: "Análisis de datos",
    hint: "Datos para decidir",
    icon: <Icon d="M3 3v18h18M7 15v-4M12 15V7M17 15v-7" />,
  },
  {
    href: "/tendencias",
    label: "Tendencias",
    hint: "Tendencias y campañas",
    icon: <Icon d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" />,
  },
  {
    href: "/auditor",
    label: "Auditor web",
    hint: "SEO de una página",
    icon: (
      <Icon>
        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
        <path d="M12 12l4-4" />
      </Icon>
    ),
  },
  {
    href: "/privacidad",
    label: "Privacidad",
    hint: "Privacidad y datos",
    icon: <Icon d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  },
  {
    href: "/inventario",
    label: "Inventario",
    hint: "Control de stock",
    icon: <Icon d="M20 7H4a2 2 0 0 1 0-4h16a2 2 0 0 1 0 4zM4 7v13h16V7M9 7v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 13h6M9 17h4" />,
  },
  {
    // Tienda (2026-12-03): el escaparate público /tienda y su gestión
    // en /tienda/admin (ModuleShell + TiendaPanel, patrón Inventario).
    // La entrada del menú apunta al escaparate: desde ahí el admin ve
    // el enlace «Gestionar tienda». La gestión vive en el grupo
    // Negocio para el acento; el backend debe incluir "tienda" en los
    // módulos del perfil o la entrada no se muestra (filtro por perfil).
    href: "/tienda",
    label: "Tienda",
    hint: "Catálogo y ventas",
    icon: (
      <Icon>
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </Icon>
    ),
  },
  {
    href: "/perfil",
    label: "Mi perfil",
    hint: "Foto y datos del usuario",
    icon: (
      <Icon>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-1a8 8 0 0 1 16 0v1" />
      </Icon>
    ),
  },
  {
    href: "/usuarios",
    label: "Control de usuarios",
    hint: "Cuentas y roles",
    adminOnly: true,
    icon: (
      <Icon>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M19 8v6M22 11h-6" />
      </Icon>
    ),
  },
  {
    href: "/ajustador",
    label: "Ajustador",
    hint: "Mejora continua",
    adminOnly: true,
    icon: (
      <Icon>
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </Icon>
    ),
  },
  {
    href: "/terminal",
    label: "Terminal",
    hint: "Consola de pruebas",
    adminOnly: true,
    icon: (
      <Icon>
        <path d="M4 17l6-6-6-6" />
        <path d="M12 19h8" />
      </Icon>
    ),
  },
  {
    href: "/flujos",
    label: "Flujos",
    hint: "Automatizaciones",
    icon: (
      <Icon>
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <circle cx="12" cy="18" r="2.5" />
        <path d="M8.2 7.2l2.4 8.4M15.8 7.2l-2.4 8.4M8.5 6h7" />
      </Icon>
    ),
  },
  {
    href: "/planes",
    label: "Planes",
    hint: "Precios y prueba gratis",
    icon: (
      <Icon>
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        <circle cx="7" cy="7" r="1.5" />
      </Icon>
    ),
  },
  {
    // Ruta propia 2026-11-23: antes el portal solo vivía dentro de
    // /business y el cliente vinculado no tenía "business" en sus
    // módulos, así que no podía llegar a su portal desde el menú.
    href: "/portal",
    label: "Portal cliente",
    hint: "Tus facturas y citas",
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8.5" cy="11" r="2" />
        <path d="M14 9.5h4M14 13.5h4M5.5 16.5h5" />
      </Icon>
    ),
  },
  {
    // Asesoría de Imagen (2026-12-10): colorimetría personal estilo
    // coreano, guía por reglas con las 12 estaciones. Herramienta
    // gratuita, sin análisis por IA ni probador virtual.
    href: "/asesoria-imagen",
    label: "Asesoría de Imagen",
    hint: "Colorimetría personal · estilo coreano",
    icon: (
      <Icon>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a9 9 0 0 1 0 18" />
        <circle cx="12" cy="12" r="3" />
      </Icon>
    ),
  },
];

// Clave del diccionario ES/EN por ruta (lib/i18n): la etiqueta y la
// descripción visibles salen de ahí, no de los textos fijos de MODULES
// (que quedan como respaldo si una ruta no tiene entrada).
export const KEY_BY_HREF: Record<string, NavKey> = {
  "/inicio": "inicio",
  "/": "invertir",
  "/estudiar": "estudiar",
  "/crear": "crear",
  "/analizador": "analizador",
  "/crm": "crm",
  "/referidos": "referidos",
  "/business": "business",
  "/espacio": "espacio",
  "/facturas": "facturas",
  "/correos": "correos",
  "/chat": "chat",
  "/asistente": "asistente",
  "/recomendaciones": "recomendaciones",
  "/desarrollo": "desarrollo",
  "/talento": "talento",
  "/riesgos": "riesgos",
  "/planillas": "planillas",
  "/analisis": "analisis",
  "/tendencias": "tendencias",
  "/auditor": "auditor",
  "/privacidad": "privacidad",
  "/inventario": "inventario",
  "/tienda": "tienda",
  "/perfil": "perfil",
  "/usuarios": "usuarios",
  "/ajustador": "ajustador",
  "/terminal": "terminal",
  "/flujos": "flujos",
  "/planes": "planes",
  "/portal": "portal",
  "/asesoria-imagen": "asesoriaImagen",
  "/herramientas": "herramientas",
};

/** Conjunto mínimo de prueba (fail-closed, 2026-11-23): si el perfil
 * falla, estos son los únicos módulos visibles — aprendizaje y perfil,
 * sin Invertir operativo ni módulos de negocio/admin. Es el mismo
 * conjunto que MODULOS_PRUEBA del backend (perfiles.py) menos
 * "portal", que no es entrada de este menú. Claves
 * NavKey, las mismas que devuelve GET /api/acceso/perfil. */
export const PRUEBA_MIN_KEYS: readonly string[] = [
  "inicio",
  "estudiar",
  "crear",
  "asistente",
  "perfil",
  "planes",
  "herramientas",
];

/** Rutas con presentación propia en la landing (no se listan entre los
 * "módulos extra"): la propia portada (/inicio), Invertir (raíz),
 * Estudiar y Crear (los 4 pilares). */
export const LANDING_PRESENTATION_HREFS: readonly string[] = ["/inicio", "/", "/estudiar", "/crear", "/herramientas"];

/** Claves de módulo para la landing (M8, 2026-11-13): se derivan de
 * MODULES, así el "24 módulos" de la franja de confianza no se
 * desincroniza si el menú añade o quita una ruta. Los 3 módulos
 * solo-admin van marcados para que la landing no prometa a un visitante
 * de prueba módulos que no verá en su menú. */
export function landingModuleKeys(): { key: NavKey; adminOnly: boolean }[] {
  return MODULES.filter((m) => !LANDING_PRESENTATION_HREFS.includes(m.href)).map((m) => ({
    key: KEY_BY_HREF[m.href],
    adminOnly: "adminOnly" in m && (m as { adminOnly?: boolean }).adminOnly === true,
  }));
}

/** Familias de navegación (Fase 5, F1): las 30 rutas, sin borrar ni
 * renombrar ninguna. Se sigue la propuesta de la auditoría; dos rutas
 * que la propuesta no nombraba se ubican por afinidad y se reportan:
 * Recomendaciones (cursos y herramientas) en Estudiar, Desarrollo
 * digital (adaptación para empresas) en Negocio. Inicio (2026-11-06)
 * ya no está dentro de Invertir: es un botón independiente siempre
 * visible encima de los grupos y conserva el acento Invertir por
 * afinidad (familyForHref cae en «invertir» si no hay grupo). Las 4
 * rutas nuevas de Negocio
 * (Talento humano, Gestión de Riesgos, Planillas, Análisis de datos)
 * enlazan a páginas que crea el agente Frontend; hasta entonces el
 * enlace existe en el menú pero la página aún no está servida. Las 3
 * guías de /estudiar/manual-* pertenecen a la familia Estudiar SIN
 * entrada propia en el menú: el grupo las reconoce para el acento y la
 * familia abierta en móvil, y el menú las filtra porque no están en
 * MODULES. */
export const GROUPS: { key: string; hrefs: string[] }[] = [
  { key: "invertir", hrefs: ["/"] },
  { key: "estudiar", hrefs: ["/estudiar", "/estudiar/diplomado", "/herramientas", "/estudiar/manual-plataforma", "/estudiar/manual-invertir", "/estudiar/manual-negocio", "/estudiar/juego", "/estudiar/rutas", "/recomendaciones"] },
  { key: "crear", hrefs: ["/crear", "/tendencias", "/analizador"] },
  { key: "negocio", hrefs: ["/crm", "/referidos", "/business", "/facturas", "/correos", "/inventario", "/tienda", "/tienda/admin", "/desarrollo", "/talento", "/riesgos", "/planillas", "/analisis", "/planes", "/portal"] },
  { key: "personal", hrefs: ["/espacio", "/perfil", "/asesoria-imagen"] },
  { key: "sistema", hrefs: ["/chat", "/asistente", "/auditor", "/privacidad", "/usuarios", "/ajustador", "/terminal", "/flujos"] },
];

/** Acentos por familia (F13, decisión de Rubén 2026-11-02): UN acento por
 * familia, codificado AQUÍ y en ningún otro sitio. El acento de marca
 * (emerald) es la familia Invertir; el rojo queda reservado a
 * peligro/riesgo y no es acento de familia. Los colores de rol (p. ej.
 * super-admin violet) son otro sistema y no se tocan aquí. Las clases
 * van literales: Tailwind no genera clases interpoladas. Los acentos
 * decorativos dentro de paneles (p. ej. teal en Espacio, cyan en
 * Correos) quedan como decoración interna, no como identidad de
 * familia; si Rubén quiere alinearlos, es un pase aparte. */
export const FAMILY_ACCENT: Record<
  string,
  { active: string; hint: string; dot: string; ring: string }
> = {
  invertir: {
    active: "bg-emerald-700 text-white ring-emerald-500/50",
    hint: "text-emerald-100/90",
    dot: "bg-emerald-500",
    ring: "focus-visible:ring-emerald-500/60",
  },
  estudiar: {
    active: "bg-sky-700 text-white ring-sky-500/50",
    hint: "text-sky-100/90",
    dot: "bg-sky-500",
    ring: "focus-visible:ring-sky-500/60",
  },
  crear: {
    active: "bg-violet-600 text-white ring-violet-500/50",
    hint: "text-violet-100/90",
    dot: "bg-violet-500",
    ring: "focus-visible:ring-violet-500/60",
  },
  negocio: {
    active: "bg-amber-700 text-white ring-amber-500/50",
    hint: "text-amber-100/90",
    dot: "bg-amber-500",
    ring: "focus-visible:ring-amber-500/60",
  },
  personal: {
    active: "bg-teal-700 text-white ring-teal-500/50",
    hint: "text-teal-100/90",
    dot: "bg-teal-500",
    ring: "focus-visible:ring-teal-500/60",
  },
  sistema: {
    active: "bg-zinc-600 text-white ring-zinc-500/50",
    hint: "text-zinc-100/90",
    dot: "bg-zinc-400",
    ring: "focus-visible:ring-zinc-500/60",
  },
};

/** Familia de una ruta (o "invertir" si no está en ningún grupo). */
export function familyForHref(href: string): string {
  const g = GROUPS.find((gr) => gr.hrefs.includes(href));
  return g ? g.key : "invertir";
}

/** Categorías de presentación (Fase 4, 2026-11-23): las 6 familias se
 * presentan bajo 4 categorías, SIN cambiar rutas ni claves de módulos:
 * Simulación de Inversión (invertir), Academia (estudiar), Contenido
 * (crear), Gestión (negocio + personal) y Sistema aparte. */
export const CATEGORIES: { key: string; groups: string[] }[] = [
  { key: "sim", groups: ["invertir"] },
  { key: "academia", groups: ["estudiar"] },
  { key: "contenido", groups: ["crear"] },
  { key: "gestion", groups: ["negocio", "personal"] },
  { key: "sistema", groups: ["sistema"] },
];

/** Clave i18n (t.landing) del título de cada categoría. */
export const CATEGORY_TITLE_KEY: Record<string, string> = {
  sim: "catSimTitle",
  academia: "catAcademyTitle",
  contenido: "catContentTitle",
  gestion: "catManageTitle",
  sistema: "catSystemTitle",
};

export function categoryForHref(href: string): string {
  const family = familyForHref(href);
  const cat = CATEGORIES.find((c) => c.groups.includes(family));
  return cat ? cat.key : "sim";
}

const HREF_BY_KEY: Record<string, string> = Object.fromEntries(
  Object.entries(KEY_BY_HREF).map(([href, key]) => [key, href]),
);

/** Módulos de la landing agrupados por categoría (M8 + Fase 4). */
export function landingModulesByCategory(): {
  category: string;
  items: { key: NavKey; adminOnly: boolean }[];
}[] {
  const all = landingModuleKeys();
  return CATEGORIES.map((c) => ({
    category: c.key,
    items: all.filter((m) => categoryForHref(HREF_BY_KEY[m.key] ?? "") === c.key),
  })).filter((g) => g.items.length > 0);
}

