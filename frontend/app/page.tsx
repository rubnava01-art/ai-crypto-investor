import type { Metadata } from "next";
import { Landing } from "../components/Landing";
import { RootGate } from "../components/RootGate";

/** Raíz (Fase 3 mejoras-v1, SEO; bienvenida inmediata 2026-12-15;
 * home breve 2026-12-15): componente de SERVIDOR. El HTML inicial
 * trae siempre la bienvenida pública (<Landing />) con el contenido
 * principal — héroe con marca, saludo, introducción rápida y CTA,
 * qué incluye el sistema, planes resumidos y preguntas frecuentes
 * cortas — en vez de una cáscara vacía que solo se llenaba en el
 * cliente. El contenido largo (módulos, seguridad, IA, etapas, FAQ
 * completo) vive en /herramientas (PlatformGuide) y la calculadora
 * de interés compuesto en su página pública de herramienta.
 *
 * Antes (corrección QA H2 2026-11-25) la raíz leía la cookie
 * marcadora `gpb_session` y, con sesión marcada, servía la cáscara
 * del dashboard ("Cargando…"): en el iPhone de Rubén, con la cookie
 * presente o caducada, la raíz se quedaba en carga sin contenido
 * ("ahora no sale nada", 2026-12-15). Ahora el servidor ya no decide
 * la cáscara: sirve la bienvenida para todos y RootGate confirma el
 * token real tras hidratar, sin tapar la pantalla. La ruta deja de
 * leer cookies y vuelve a ser estática (más rápida y cacheable); el
 * SEO no cambia: un bot recibe la landing completa, como siempre.
 * /herramientas existe (app/herramientas/page.tsx); su PENDIENTE.md
 * dice RECONCILIADO desde 2026-11-26 — el comentario anterior, que
 * decía que sus archivos no existían, quedó obsoleto (F17, 2026-12-02). */
export const metadata: Metadata = {
  title: "Grow Business Platform — Invierte, estudia y crea",
  // Fase 4 mejoras-v1, tarea 1: la descripción es la promesa del
  // subtítulo, una sola frase (unificación Fase 3, sin cifras nuevas).
  description:
    "Invierte en simulación, aprende, crea contenido y gestiona tu negocio con un solo inicio de sesión.",
  alternates: { canonical: "https://crypto-investor-web.onrender.com/" },
  openGraph: {
    title: "Grow Business Platform — Invierte, estudia y crea",
    description:
      "Invierte en simulación, aprende, crea contenido y gestiona tu negocio con un solo inicio de sesión.",
    url: "https://crypto-investor-web.onrender.com",
    siteName: "Grow Business Platform",
    locale: "es_MX",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Grow Business Platform — Simulación, sin dinero real",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Grow Business Platform — Invierte, estudia y crea",
    description:
      "Invierte en simulación, aprende, crea contenido y gestiona tu negocio con un solo inicio de sesión.",
    images: ["/og.png"],
  },
};

export default function HomePage() {
  return <RootGate landing={<Landing />} />;
}
