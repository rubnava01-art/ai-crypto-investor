import type { MetadataRoute } from "next";

/** Sitemap (gestión SEO 2026-11-03, reel Peter Lead).
 * Solo las entradas públicas con contenido real sin sesión: la raíz,
 * /login, /planes, /contacto, /herramientas (TBT-Herramientas, FASE 2,
 * C-1, 2026-11-24: pública de verdad, sin ModuleShell, con contenido
 * SSR), /herramientas/envios (Envíos 2026-11-25: simulación pública,
 * mismo patrón), /verificar-correo (pública: verifica el enlace del
 * correo sin sesión) y las 4 /legal/* de la Fase 2 mejoras-v1. El resto de rutas
 * vive tras login (token en localStorage) y no se lista, porque un bot
 * no vería contenido real en ellas. /planes se añadió en Fase 4
 * (2026-11-23) y se hizo pública de verdad en Fase 4 mejoras-v1
 * (2026-11-25, tarea 2) y en el arreglo rápido del 25 nov (ambas
 * soluciones coincidían: PublicNav + PlanesPanel, sin ModuleShell). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://crypto-investor-web.onrender.com";
  return [
    {
      url: `${base}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${base}/planes`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // /start (2026-12-17): landing pública de captación para
    // Instagram/ManyChat, estática y sin sesión.
    {
      url: `${base}/start`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/herramientas`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Recursos (2026-12-06): página pública, mismo patrón que
    // /herramientas (PublicNav + contenido sin sesión).
    {
      url: `${base}/recursos`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Aprende gratis (lote D, 2026-12-16): conocimiento básico
    // gratuito en 3 rutas, página pública sin sesión.
    {
      url: `${base}/aprende`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Sobre el fundador (narrativa 2026-12-16): bio, formación y
    // publicaciones reales de Rubén Navarrete, página pública.
    {
      url: `${base}/sobre-el-fundador`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/envios`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Calculadora de interés compuesto (2026-12-15): página pública
    // propia, mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/calculadora-interes-compuesto`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Pack Empresa USA (2026-12-20): páginas públicas propias,
    // mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/empresa-usa`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/calculadora-empresa-usa`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Grants USA (2026-12-20): páginas públicas propias, mismo patrón.
    {
      url: `${base}/herramientas/grants-usa`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/herramientas/verificador-grants-usa`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Asesoría de Deudas (2026-12-21): página pública propia,
    // mismo patrón que /herramientas/envios.
    {
      url: `${base}/herramientas/asesoria-deudas`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Muestra gratuita del Módulo 1 del Diplomado (2026-12-21):
    // página pública con código especial.
    {
      url: `${base}/estudiar/diplomado/muestra`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Verificación pública de certificados (2026-12-21).
    {
      url: `${base}/verificar`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    // Tienda (2026-12-03): escaparate público, mismo patrón que
    // /herramientas (PublicNav + contenido sin sesión).
    {
      url: `${base}/tienda`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/contacto`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Fase 3 mejoras-v1, tarea 3: /verificar-correo es pública (sin
    // sesión) y tiene contenido real (verificación + reenvío).
    {
      url: `${base}/verificar-correo`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Fase 2 mejoras-v1, tarea 1: textos legales públicos (borradores).
    {
      url: `${base}/legal/terminos`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/legal/privacidad`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/legal/cookies`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    // Fase 2 mejoras-v1, tarea 3: reembolsos y cancelación.
    {
      url: `${base}/legal/reembolsos`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
