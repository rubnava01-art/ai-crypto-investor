// Recursos (2026-12-06): página pública /recursos.
// Módulo PURO (sin React): lo consumen <RecursosSection /> y el test
// lib/recursos.test.ts. Adaptación (NO copia) de la página de recursos
// de referencia: copy original en voz de Rubén, sin contenido de
// Ecuador, sin sección de salud, sin recursos inventados.
//
// - 4 problemas reales de negocio; cada uno apunta a una herramienta
//   o calculadora REAL de la plataforma (el camino es problema →
//   herramienta → Asistente gratis → /contacto).
// - Catálogo que enlaza SOLO a cosas reales: las 38 herramientas de
//   lib/herramientas.ts, la calculadora de publicidad de esta página,
//   las 3 rutas reales de lib/roadmaps.ts (la 4ª es comingSoon, sin
//   href), los 8 productos de pago de la Tienda (6 guías $19.99, Pack
//   $59.99, Academia $400 — precios reales de los seeds de
//   backend/app/api/tienda.py, siempre marcados como de pago) y la
//   ayuda (Asistente + /contacto). Los 3 servicios sin precio NO van
//   aquí: ya tienen su banda en /herramientas.
// - Calculadora de publicidad: función pura calcularPublicidad. NO
//   duplica la de rentabilidad (margen/punto de equilibrio): esta es
//   sobre gasto en anuncios — mensajes que compra el presupuesto y
//   ventas necesarias para cubrirlo.

import { HERRAMIENTAS, type HerramientaId } from "./herramientas";
import { ROADMAPS } from "./roadmaps";

/** Clave de localStorage del camino elegido (patrón roadmaps:
 * gbp-roadmaps-v1). Guarda solo el id del problema. */
export const RECURSOS_CAMINO_KEY = "gbp-recursos-camino-v1";

export type ProblemaId = "publicidad" | "visitas" | "tiempo" | "dinero" | "empresa" | "financiamiento";

/** La calculadora de publicidad vive en /recursos y se referencia
 * como herramienta del camino del problema 1. */
export type CaminoHerramientaId = HerramientaId | "calculadora-publicidad";

export interface ProblemaDef {
  id: ProblemaId;
  /** Claves i18n bajo t.recursos. */
  titleKey: string;
  descKey: string;
  /** Herramienta o calculadora real que resuelve el problema. */
  toolId: CaminoHerramientaId;
}

export const PROBLEMAS: ProblemaDef[] = [
  {
    id: "publicidad",
    titleKey: "problem1Title",
    descKey: "problem1Desc",
    toolId: "calculadora-publicidad",
  },
  {
    id: "visitas",
    titleKey: "problem2Title",
    descKey: "problem2Desc",
    toolId: "copies",
  },
  {
    id: "tiempo",
    titleKey: "problem3Title",
    descKey: "problem3Desc",
    toolId: "tendencias",
  },
  {
    id: "dinero",
    titleKey: "problem4Title",
    descKey: "problem4Desc",
    toolId: "rentabilidad",
  },
  // Pack Empresa USA (2026-12-20): abrir la empresa en USA sin
  // gastar de más ni caer en promesas de crédito.
  {
    id: "empresa",
    titleKey: "problem5Title",
    descKey: "problem5Desc",
    toolId: "empresaUsa",
  },
  // Grants USA (2026-12-20): financiamiento sin deuda ni estafas.
  {
    id: "financiamiento",
    titleKey: "problem6Title",
    descKey: "problem6Desc",
    toolId: "grantsUsa",
  },
];

export function problemaById(id: string): ProblemaDef | undefined {
  return PROBLEMAS.find((p) => p.id === id);
}

// ---------------------------------------------------------------- catálogo --

export type RecursoKind = "herramienta" | "calculadora" | "ruta" | "producto" | "ayuda";

export interface RecursoCatalogo {
  kind: RecursoKind;
  /** Id estable (herramienta, slug de ruta/producto, o ayuda). */
  id: string;
  /** Destino real, o null cuando no hay enlace (comingSoon, Asistente). */
  href: string | null;
  /** Acceso libre sin cuenta. */
  free?: boolean;
  /** En preparación: sin enlace, marcado «Próximamente». */
  comingSoon?: boolean;
  /** Acción en la página (solo Asistente: abre el chat flotante). */
  action?: "asistente";
  /** Precio real en centavos (solo productos de pago). */
  priceCents?: number;
}

/** Productos de pago de la Tienda (seeds reales de
 * backend/app/api/tienda.py, verificados 2026-12-03): 6 guías $19.99,
 * Pack $59.99, Academia $400 y el Diplomado de IA $49.99 (2026-12-14). Nombres propios de los seeds; la
 * descripción vive en i18n (recursos.prod*Desc, copia de los seeds). */
export interface TiendaProducto {
  slug: string;
  name: string;
  priceCents: number;
  /** Clave i18n de la descripción bajo t.recursos. */
  descKey: string;
}

export const TIENDA_PRODUCTOS: TiendaProducto[] = [
  { slug: "manual-ia-para-emprendedores", name: "Manual de IA para Emprendedores", priceCents: 1999, descKey: "prodManualIaDesc" },
  { slug: "manual-de-claude", name: "Manual de Muse", priceCents: 1999, descKey: "prodManualClaudeDesc" },
  { slug: "manual-de-marketing-2027", name: "Manual de Marketing 2027", priceCents: 1999, descKey: "prodManualMktDesc" },
  { slug: "whatsapp-vende", name: "WhatsApp Vende", priceCents: 1999, descKey: "prodWhatsappDesc" },
  { slug: "sistema-de-contenido-con-ia", name: "Sistema de Contenido con IA", priceCents: 1999, descKey: "prodContenidoDesc" },
  { slug: "marca-personal-rentable", name: "Marca Personal Rentable", priceCents: 1999, descKey: "prodMarcaDesc" },
  { slug: "pack-creador-completo", name: "Pack Creador Completo", priceCents: 5999, descKey: "prodPackDesc" },
  { slug: "academia-de-negocios", name: "Academia de Negocios", priceCents: 40000, descKey: "prodAcademiaDesc" },
  { slug: "diplomado-inteligencia-artificial", name: "Diplomado de Inteligencia Artificial", priceCents: 4999, descKey: "prodDiplomadoDesc" },
];

/** Catálogo completo, en orden de sección: herramientas (38), la
 * calculadora de publicidad, rutas (4, una en preparación), productos
 * de pago (8) y ayuda (2). Total: 48 entradas. */
export const RECURSOS_CATALOGO: RecursoCatalogo[] = [
  ...HERRAMIENTAS.map((tool) => ({
    kind: "herramienta" as const,
    id: tool.id,
    href: tool.href,
    free: tool.free,
  })),
  {
    kind: "calculadora",
    id: "calculadora-publicidad",
    href: "/recursos#calculadora-publicidad",
    free: true,
  },
  ...ROADMAPS.map((roadmap) => ({
    kind: "ruta" as const,
    id: roadmap.slug,
    href: roadmap.comingSoon ? null : `/estudiar/rutas/${roadmap.slug}`,
    comingSoon: roadmap.comingSoon,
  })),
  ...TIENDA_PRODUCTOS.map((producto) => ({
    kind: "producto" as const,
    id: producto.slug,
    href: `/tienda/${producto.slug}`,
    priceCents: producto.priceCents,
  })),
  { kind: "ayuda", id: "asistente", href: null, action: "asistente" as const, free: true },
  { kind: "ayuda", id: "contacto", href: "/contacto", free: true },
];

// ------------------------------------------------- calculadora de publicidad --

export interface PublicidadInput {
  /** Precio de venta por unidad, en USD. Debe ser > 0. */
  precioVenta: number;
  /** Costo por unidad, en USD. Puede ser 0. */
  costoUnidad: number;
  /** Presupuesto total de publicidad, en USD. Puede ser 0. */
  presupuesto: number;
  /** Costo por mensaje (p. ej. por conversación iniciada). Debe ser > 0. */
  costoPorMensaje: number;
}

export interface PublicidadResult {
  /** Margen por venta = precio − costo. */
  margenPorVenta: number | null;
  /** Mensajes que compra el presupuesto (enteros, hacia abajo). */
  mensajesEstimados: number | null;
  /** Ventas necesarias para cubrir el presupuesto; null si el margen
   * es 0 o negativo (vender no cubre nunca el presupuesto). */
  ventasNecesarias: number | null;
  /** Ganancia neta estimada = mensajes × margen − presupuesto.
   * Supone que cada mensaje termina en una venta: es el techo
   * optimista, no una promesa (la UI lo dice así). */
  gananciaNetaEstimada: number | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const RESULTADO_NULO: PublicidadResult = {
  margenPorVenta: null,
  mensajesEstimados: null,
  ventasNecesarias: null,
  gananciaNetaEstimada: null,
};

/** Matemática de la calculadora de publicidad. Entradas inválidas
 * (no finitas, negativas, precio ≤ 0 o costo por mensaje ≤ 0) devuelven
 * todo null: nunca se divide entre cero ni se muestra un infinito. */
export function calcularPublicidad(input: PublicidadInput): PublicidadResult {
  const { precioVenta, costoUnidad, presupuesto, costoPorMensaje } = input;
  const invalido =
    [precioVenta, costoUnidad, presupuesto, costoPorMensaje].some(
      (v) => typeof v !== "number" || !Number.isFinite(v) || v < 0,
    ) ||
    precioVenta <= 0 ||
    costoPorMensaje <= 0;
  if (invalido) return { ...RESULTADO_NULO };
  const margen = round2(precioVenta - costoUnidad);
  const mensajes = Math.floor(presupuesto / costoPorMensaje);
  const ventas = margen > 0 ? Math.ceil(presupuesto / margen) : null;
  const ganancia = round2(mensajes * margen - presupuesto);
  if (!Number.isFinite(mensajes) || !Number.isFinite(ganancia)) {
    return { ...RESULTADO_NULO };
  }
  return {
    margenPorVenta: margen,
    mensajesEstimados: mensajes,
    ventasNecesarias: ventas,
    gananciaNetaEstimada: ganancia,
  };
}
