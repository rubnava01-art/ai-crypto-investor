import type { MetadataRoute } from "next";

/** Sitemap (gestión SEO 2026-11-03, reel Peter Lead).
 * Solo las entradas públicas con contenido real sin sesión: la raíz,
 * /planes, /contacto, /herramientas (TBT-Herramientas, FASE 2,
 * C-1, 2026-11-24: pública de verdad, sin ModuleShell, con contenido
 * SSR), /herramientas/envios (Envíos 2026-11-25: simulación pública,
 * mismo patrón), /verificar-correo (pública: verifica el enlace del
 * correo sin sesión) y las 4 /legal/* de la Fase 2 mejoras-v1. El resto de rutas
 * vive tras login (token en localStorage) y no se lista, porque un bot
 * no vería contenido real en ellas. /planes se añadió en Fase 4
 * (2026-11-23) y se hizo pública de verdad en Fase 4 mejoras-v1
 * (2026-11-25, tarea 2) y en el arreglo rápido del 25 nov (ambas
 * soluciones coincidían: PublicNav + PlanesPanel, sin ModuleShell).
 * 2026-12-22 (SEO compartir): fuera /login (declara noindex en
 * app/login/layout.tsx, no debe competir ni listarse); entran las
 * herramientas públicas con página propia que faltaban (mapa de
 * calor, asesor de podcast, contador de redes, descuento, precio
 * de venta, punto de equilibrio y WhatsApp — todas PublicNav +
 * Footer sin ModuleShell, verificadas); lastModified con fecha
 * fija real en vez de new Date() (que fingía frescura diaria). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://crypto-investor-web.onrender.com";
  // Fecha fija real de esta revisión del sitemap (2026-12-22):
  // se actualiza a mano cuando cambia el contenido público, no
  // en cada petición como hacía new Date().
  const lastModified = "2026-12-29";
  return [
    {
      url: `${base}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/planes`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // /start (2026-12-17): landing pública de captación para
    // Instagram/ManyChat, estática y sin sesión.
    {
      url: `${base}/start`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/herramientas`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Recursos (2026-12-06): página pública, mismo patrón que
    // /herramientas (PublicNav + contenido sin sesión).
    {
      url: `${base}/recursos`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Aprende gratis (lote D, 2026-12-16): conocimiento básico
    // gratuito en 3 rutas, página pública sin sesión.
    {
      url: `${base}/aprende`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Sobre el fundador (narrativa 2026-12-16): bio, formación y
    // publicaciones reales de Rubén Navarrete, página pública.
    {
      url: `${base}/sobre-el-fundador`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/envios`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Calculadora de interés compuesto (2026-12-15): página pública
    // propia, mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/calculadora-interes-compuesto`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Mapa de calor publicitario (2026-12-19): página pública propia.
    {
      url: `${base}/herramientas/mapa-calor-publicitario`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Asesor de podcast: página pública propia.
    {
      url: `${base}/herramientas/asesor-podcast`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Contador de redes: página pública propia.
    {
      url: `${base}/herramientas/contador-redes`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Calculadora de descuento: página pública propia.
    {
      url: `${base}/herramientas/descuento`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Calculadora de precio de venta: página pública propia.
    {
      url: `${base}/herramientas/precio-venta`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Calculadora de punto de equilibrio: página pública propia.
    {
      url: `${base}/herramientas/punto-equilibrio`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Enlace de WhatsApp: página pública propia.
    {
      url: `${base}/herramientas/whatsapp`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Pack Empresa USA (2026-12-20): páginas públicas propias,
    // mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/empresa-usa`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/calculadora-empresa-usa`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Grants USA (2026-12-20): páginas públicas propias, mismo patrón.
    {
      url: `${base}/herramientas/grants-usa`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/verificador-grants-usa`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Asesoría de Deudas (2026-12-21): página pública propia,
    // mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/asesoria-deudas`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Generador de ideas de app (2026-12-28): página pública propia.
    {
      url: `${base}/herramientas/generador-ideas-app`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/estrategia-camisetas`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/llamadas-resenas`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/dropshipping-ia`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Muestra gratuita del Módulo 1 del Diplomado (2026-12-21):
    // página pública con código especial.
    {
      url: `${base}/estudiar/diplomado/muestra`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Verificación pública de certificados (2026-12-21).
    {
      url: `${base}/verificar`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    // Tienda (2026-12-03): escaparate público, mismo patrón que
    // /herramientas (PublicNav + contenido sin sesión).
    {
      url: `${base}/tienda`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/contacto`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Fase 3 mejoras-v1, tarea 3: /verificar-correo es pública (sin
    // sesión) y tiene contenido real (verificación + reenvío).
    {
      url: `${base}/verificar-correo`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Fase 2 mejoras-v1, tarea 1: textos legales públicos (borradores).
    {
      url: `${base}/legal/terminos`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/legal/privacidad`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/legal/cookies`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Fase 2 mejoras-v1, tarea 3: reembolsos y cancelación.
    {
      url: `${base}/legal/reembolsos`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
