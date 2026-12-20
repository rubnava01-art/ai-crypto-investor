// Sección «Aprende gratis» (lote D, 2026-12-16, pedido de Rubén:
// conocimiento básico gratis porque la gente ya no quiere
// mensualidades). Módulo PURO: solo reúne contenido gratuito que ya
// existe (herramientas libres de lib/herramientas.ts + la calculadora
// de publicidad y las rutas de /recursos). Nada de contenido
// inventado: cada pieza enlaza a una ruta real y funciona sin
// cuenta. Lo verifica lib/aprende.test.ts contra HERRAMIENTAS.

import type { HerramientaId } from "./herramientas";

export interface AprendePiece {
  /** Herramienta libre real (su href sale de HERRAMIENTAS) o pieza
   * de enlace directo (calculadora de publicidad, rutas). */
  toolId?: HerramientaId;
  /** Solo para piezas sin toolId: ruta real ya existente. */
  href?: string;
  /** Clave i18n en t.aprende con «qué aprendes en 5 minutos». */
  learnKey: string;
  /** Clave i18n en t.aprende con el título (solo piezas sin toolId;
   * las de herramienta reusan su título real). */
  titleKey?: string;
}

export interface AprendeRoute {
  id: "dinero" | "vende" | "crea";
  titleKey: string;
  descKey: string;
  pieces: AprendePiece[];
}

export const APRENDE_ROUTES: AprendeRoute[] = [
  {
    id: "dinero",
    titleKey: "routeMoneyTitle",
    descKey: "routeMoneyDesc",
    pieces: [
      { toolId: "calculadora", learnKey: "learnCalculadora" },
      { toolId: "bitcoin", learnKey: "learnBitcoin" },
      { toolId: "puntoEquilibrio", learnKey: "learnPuntoEquilibrio" },
      { toolId: "envios", learnKey: "learnEnvios" },
    ],
  },
  {
    id: "vende",
    titleKey: "routeSellTitle",
    descKey: "routeSellDesc",
    pieces: [
      { toolId: "precioVenta", learnKey: "learnPrecioVenta" },
      { toolId: "whatsapp", learnKey: "learnWhatsapp" },
      { toolId: "descuento", learnKey: "learnDescuento" },
      { toolId: "contadorRedes", learnKey: "learnContador" },
    ],
  },
  {
    id: "crea",
    titleKey: "routeCreateTitle",
    descKey: "routeCreateDesc",
    pieces: [
      { toolId: "asesorPodcast", learnKey: "learnPodcast" },
      { toolId: "mapaCalor", learnKey: "learnMapaCalor" },
      { href: "/recursos#calculadora-publicidad", titleKey: "pieceAdsTitle", learnKey: "learnAds" },
      { href: "/recursos", titleKey: "pieceRoutesTitle", learnKey: "learnRoutes" },
    ],
  },
];
