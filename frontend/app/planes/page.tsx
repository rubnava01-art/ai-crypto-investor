import type { Metadata } from "next";
import { PlanesPublic } from "../../components/PlanesPublic";
import { shareMetadata } from "../../lib/seo";

/** Módulo Planes (2026-11-06): sección de precios de suscripción de
 * Grow Business Platform — Esencial $19, Crecimiento $49, Negocio
 * Total $99 al mes, todos con 14 días de prueba gratis (precios
 * aprobados por Rubén). Solo muestra los planes; no hay cobro en
 * línea todavía.
 *
 * Fase 4 mejoras-v1, tarea 2: la página es PÚBLICA (componente de
 * servidor con metadata + <PlanesPublic />): ya no pasa por
 * ModuleShell, que redirige a /login sin sesión. El sitemap ya la
 * listaba como pública; ahora lo es de verdad. */
// Blindaje (2026-12-17): /planes carga siempre — es estática y no
// depende de la API (los precios viven en i18n); force-static lo
// hace explícito para que ningún cambio futuro la vuelva dinámica
// sin darse cuenta.
export const dynamic = "force-static";

export const metadata: Metadata = shareMetadata({
  title: "Planes — Grow Business Platform",
  description:
    "Esencial $19, Crecimiento $49 y Negocio Total $99 al mes, todos con 14 días de prueba gratis.",
  path: "/planes",
});

export default function PlanesPage() {
  return <PlanesPublic />;
}
