// Catálogo de herramientas vendibles — TBT-Herramientas, FASE 2 (2026-11-24).
// Módulo PURO (sin React ni imports de componentes): lo consumen el
// componente <HerramientasSection /> y el test lib/herramientas.test.ts.
//
// CORTE DE LANZAMIENTO (A-4): las 34 herramientas: 26 con plan asignado
// por PLAN_FEATURE_KEYS (auditoría Agente 1, tabla §3) y 8 de acceso
// libre sin plan (Envíos + las 5 públicas 2026-12-11 + Asesor de
// podcast 2026-12-14 + Mapa de calor publicitario 2026-12-19). Las 11 «plan por
// confirmar» NO aparecen en v1; nunca Ajustador, Terminal, Control de
// usuarios, Privacidad, Perfil ni Chat.
// - featureKey: la función de PLAN_FEATURE_KEYS que cubre la herramienta;
//   el plan mínimo que la incluye se DERIVA por código en el componente
//   (mismo cálculo acumulativo que PlanesCompare), nunca se escribe a mano.
//   `null` = herramienta de acceso libre SIN plan asignado (Envíos,
//   prototipo 2026-11-25, y las 5 públicas 2026-12-11: acceso libre
//   decidido por Rubén el 2026-12-12;
//   no se inventa un plan para no tocar el contenido de /planes). El
//   componente muestra entonces el badge «Acceso libre» y no el enlace
//   «Ver en qué plan va».
// - href: ruta real de la herramienta; con ancla (#...) cuando la
//   herramienta vive dentro de una página con secciones. Todas las rutas
//   existen como app/<ruta>/page.tsx y todas las anclas existen en su
//   página (lo verifica lib/herramientas.test.ts).
// - free: las 10 de acceso libre (calculadora, educación Bitcoin, Envíos,
//   las 5 públicas 2026-12-11, el Asesor de podcast 2026-12-14 y el
//   Mapa de calor publicitario 2026-12-19,
//   100 % navegador). «Pruébala sin cuenta» solo se promete cuando la
//   herramienta tiene página pública propia (/herramientas/*): bitcoin
//   vive tras ModuleShell en /estudiar y su CTA entra por /login con
//   next de vuelta (corrección 2026-12-17).

export const HERRAMIENTA_CATEGORIES = ["invierte", "aprende", "crea", "gestiona"] as const;
export type HerramientaCategoria = (typeof HERRAMIENTA_CATEGORIES)[number];

export type HerramientaId =
  | "invertir"
  | "precios"
  | "academia"
  | "manuales"
  | "juego"
  | "videos"
  | "calculadora"
  | "conversor"
  | "grafica"
  | "indicadores"
  | "bitcoin"
  | "rentabilidad"
  | "copies"
  | "logo"
  | "mockup"
  | "tendencias"
  | "crm"
  | "facturas"
  | "inventario"
  | "correos"
  | "referidos"
  | "talento"
  | "riesgos"
  | "planillas"
  | "analisis"
  | "espacio"
  | "envios"
  | "precioVenta"
  | "whatsapp"
  | "contadorRedes"
  | "puntoEquilibrio"
  | "descuento"
  | "asesorPodcast"
  | "mapaCalor";

export interface HerramientaDef {
  id: HerramientaId;
  categoria: HerramientaCategoria;
  /** Función de PLAN_FEATURE_KEYS que cubre la herramienta, o `null` si
   * todavía no tiene plan asignado (solo herramientas de acceso libre). */
  featureKey: string | null;
  /** Ruta (o ruta + ancla) real de la herramienta. */
  href: string;
  /** Acceso libre sin cuenta (gancho v1: calculadora, bitcoin y Envíos). */
  free?: boolean;
}

export const HERRAMIENTAS: HerramientaDef[] = [
  // Invierte — Crecimiento (fInvertir).
  { id: "invertir", categoria: "invierte", featureKey: "fInvertir", href: "/" },
  { id: "precios", categoria: "invierte", featureKey: "fInvertir", href: "/" },
  // Aprende — Crecimiento (fEstudiar).
  { id: "academia", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#estudiar-academia" },
  { id: "manuales", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#estudiar-manuales" },
  { id: "juego", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#estudiar-juego" },
  { id: "videos", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#estudiar-videos" },
  // Calculadora de interés compuesto: página pública propia desde
  // 2026-12-15 (antes vivía en el héroe de la home y el catálogo
  // apuntaba al ancla de Clases, tras login). La misma calculadora
  // sigue dentro de Clases (/estudiar#herramienta-calculadora).
  { id: "calculadora", categoria: "aprende", featureKey: "fEstudiar", href: "/herramientas/calculadora-interes-compuesto", free: true },
  { id: "conversor", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#herramienta-conversor" },
  { id: "grafica", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#herramienta-grafica" },
  { id: "indicadores", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#herramienta-indicadores" },
  { id: "bitcoin", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#herramienta-bitcoin", free: true },
  // Calculadora de rentabilidad (2026-11-25, plan servicios-calc D-2):
  // con cuenta en v1 (free: false) — el camino libre por ancla directa
  // pierde el fragmento tras el login (limitación H-08); el CTA «Probar»
  // va a /login?next=/estudiar%23herramienta-rentabilidad y aterriza
  // en la herramienta gracias al ?next= enhebrado.
  { id: "rentabilidad", categoria: "aprende", featureKey: "fEstudiar", href: "/estudiar#herramienta-rentabilidad", free: false },
  // Crea — Crecimiento (fCrear).
  { id: "copies", categoria: "crea", featureKey: "fCrear", href: "/crear#crear-copies" },
  { id: "logo", categoria: "crea", featureKey: "fCrear", href: "/crear" },
  { id: "mockup", categoria: "crea", featureKey: "fCrear", href: "/crear" },
  { id: "tendencias", categoria: "crea", featureKey: "fCrear", href: "/crear#crear-tendencias" },
  // Gestiona — Esencial (fCrm, fFacturas, fInventario, fCorreos).
  { id: "crm", categoria: "gestiona", featureKey: "fCrm", href: "/crm" },
  { id: "facturas", categoria: "gestiona", featureKey: "fFacturas", href: "/facturas" },
  { id: "inventario", categoria: "gestiona", featureKey: "fInventario", href: "/inventario" },
  { id: "correos", categoria: "gestiona", featureKey: "fCorreos", href: "/correos" },
  // Gestiona — Negocio Total (fReferidos, fTalento, fRiesgos, fPlanillas, fAnalisis).
  { id: "referidos", categoria: "gestiona", featureKey: "fReferidos", href: "/referidos" },
  { id: "talento", categoria: "gestiona", featureKey: "fTalento", href: "/talento" },
  { id: "riesgos", categoria: "gestiona", featureKey: "fRiesgos", href: "/riesgos" },
  { id: "planillas", categoria: "gestiona", featureKey: "fPlanillas", href: "/planillas" },
  { id: "analisis", categoria: "gestiona", featureKey: "fAnalisis", href: "/analisis" },
  // Gestiona — Crecimiento (fEspacio): en Gestiona por descarte (auditoría §3).
  { id: "espacio", categoria: "gestiona", featureKey: "fEspacio", href: "/espacio" },
  // Gestiona — Envíos (prototipo 2026-11-25, Fase 2 Nivel 1, simulación):
  // página pública propia, acceso libre sin cuenta ni plan asignado
  // todavía (el plan lo decide Rubén; ver featureKey: null).
  { id: "envios", categoria: "gestiona", featureKey: null, href: "/herramientas/envios", free: true },
  // Públicas 2026-12-11 (acceso libre decidido por Rubén 2026-12-12):
  // página pública propia, 100 % navegador, sin cuenta ni plan.
  { id: "precioVenta", categoria: "gestiona", featureKey: null, href: "/herramientas/precio-venta", free: true },
  { id: "whatsapp", categoria: "crea", featureKey: null, href: "/herramientas/whatsapp", free: true },
  { id: "contadorRedes", categoria: "crea", featureKey: null, href: "/herramientas/contador-redes", free: true },
  { id: "puntoEquilibrio", categoria: "gestiona", featureKey: null, href: "/herramientas/punto-equilibrio", free: true },
  { id: "descuento", categoria: "gestiona", featureKey: null, href: "/herramientas/descuento", free: true },
  // Asesor de podcast 2026-12-14 (orden de Rubén): página pública
  // propia, generador estructurado por reglas 100 % navegador,
  // acceso libre sin cuenta ni plan.
  { id: "asesorPodcast", categoria: "crea", featureKey: null, href: "/herramientas/asesor-podcast", free: true },
  // Mapa de calor publicitario 2026-12-19 (orden de Rubén): página
  // pública propia, eye-tracking con cámara + estimación algorítmica
  // 100 % navegador, acceso libre sin cuenta ni plan.
  { id: "mapaCalor", categoria: "crea", featureKey: null, href: "/herramientas/mapa-calor-publicitario", free: true },
];

/** Evento para abrir el Asistente flotante desde la sección (lo escucha
 * AsistenteChat; el chat ya existe en el layout raíz, no se crea otro). */
export const OPEN_ASISTENTE_EVENT = "growbusiness:open-asistente";
