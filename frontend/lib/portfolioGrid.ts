// Grid tipo portfolio (2026-12-23, inspiración f.inc/founders):
// objetivo + tiempo estimado por herramienta para escaneo denso.
// Módulo puro; lo verifica portfolioGrid.test.ts (39 ids, sin huecos).
import type { HerramientaId } from "./herramientas";

export const OBJETIVOS = ["abrir", "fondos", "deudas", "vender", "gestionar"] as const;
export type Objetivo = (typeof OBJETIVOS)[number];

export const TOOL_META: Record<HerramientaId, { objetivo: Objetivo; minutos: number }> = {
  invertir: { objetivo: "gestionar", minutos: 5 },
  precios: { objetivo: "gestionar", minutos: 2 },
  academia: { objetivo: "gestionar", minutos: 10 },
  manuales: { objetivo: "gestionar", minutos: 5 },
  juego: { objetivo: "gestionar", minutos: 5 },
  videos: { objetivo: "gestionar", minutos: 5 },
  calculadora: { objetivo: "fondos", minutos: 2 },
  conversor: { objetivo: "gestionar", minutos: 1 },
  grafica: { objetivo: "gestionar", minutos: 3 },
  indicadores: { objetivo: "gestionar", minutos: 3 },
  bitcoin: { objetivo: "gestionar", minutos: 5 },
  rentabilidad: { objetivo: "fondos", minutos: 3 },
  copies: { objetivo: "vender", minutos: 3 },
  logo: { objetivo: "abrir", minutos: 5 },
  mockup: { objetivo: "vender", minutos: 3 },
  tendencias: { objetivo: "vender", minutos: 3 },
  crm: { objetivo: "gestionar", minutos: 5 },
  facturas: { objetivo: "gestionar", minutos: 3 },
  inventario: { objetivo: "gestionar", minutos: 5 },
  correos: { objetivo: "vender", minutos: 3 },
  referidos: { objetivo: "vender", minutos: 3 },
  talento: { objetivo: "gestionar", minutos: 5 },
  riesgos: { objetivo: "gestionar", minutos: 5 },
  planillas: { objetivo: "gestionar", minutos: 5 },
  analisis: { objetivo: "gestionar", minutos: 5 },
  espacio: { objetivo: "gestionar", minutos: 3 },
  envios: { objetivo: "gestionar", minutos: 2 },
  precioVenta: { objetivo: "vender", minutos: 2 },
  whatsapp: { objetivo: "vender", minutos: 2 },
  contadorRedes: { objetivo: "vender", minutos: 1 },
  puntoEquilibrio: { objetivo: "fondos", minutos: 2 },
  descuento: { objetivo: "vender", minutos: 1 },
  asesorPodcast: { objetivo: "vender", minutos: 5 },
  mapaCalor: { objetivo: "vender", minutos: 3 },
  empresaUsa: { objetivo: "abrir", minutos: 4 },
  calculadoraLlc: { objetivo: "abrir", minutos: 2 },
  grantsUsa: { objetivo: "fondos", minutos: 3 },
  verificadorGrants: { objetivo: "fondos", minutos: 2 },
  asesoriaDeudas: { objetivo: "deudas", minutos: 4 },
  generadorIdeas: { objetivo: "abrir", minutos: 3 },
  estrategiaCamisetas: { objetivo: "vender", minutos: 4 },
  llamadasResenas: { objetivo: "vender", minutos: 3 },
  dropshippingIa: { objetivo: "vender", minutos: 5 },
};

// Muro de confianza honesto: clientes reales de diseño de Rubén.
// Solo nombres; sin testimonios, cifras ni logos de terceros.
export const CLIENTES_REALES = [
  "CV TOOLS",
  "TJ's Restaurant",
  "Sunset Beauty Salon",
  "Bill's Auto Upholstery",
] as const;
