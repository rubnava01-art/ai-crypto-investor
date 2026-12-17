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
  title: "Grow Business Platform — Ordena tu negocio y aprende a invertir sin arriesgar un peso",
  // Hero de negocio pequeño (2026-12-16): la descripción es el
  // subtítulo del hero, sin cifras nuevas.
  description:
    "Clientes, facturas e inventario en un solo lugar, más una academia y un simulador de inversión con dinero virtual. 14 días gratis, sin tarjeta y sin cobro automático.",
  alternates: {
    canonical: "https://crypto-investor-web.onrender.com/",
    // El idioma cambia en el cliente sobre la misma URL: hreflang
    // apunta es/en/x-default a la misma página (honesto, sin URLs
    // inventadas por idioma).
    languages: {
      es: "https://crypto-investor-web.onrender.com/",
      en: "https://crypto-investor-web.onrender.com/",
      "x-default": "https://crypto-investor-web.onrender.com/",
    },
  },
  openGraph: {
    title: "Grow Business Platform — Ordena tu negocio y aprende a invertir sin arriesgar un peso",
    description:
      "Clientes, facturas e inventario en un solo lugar, más una academia y un simulador de inversión con dinero virtual. 14 días gratis, sin tarjeta y sin cobro automático.",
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
    title: "Grow Business Platform — Ordena tu negocio y aprende a invertir sin arriesgar un peso",
    description:
      "Clientes, facturas e inventario en un solo lugar, más una academia y un simulador de inversión con dinero virtual. 14 días gratis, sin tarjeta y sin cobro automático.",
    images: ["/og.png"],
  },
};

/** JSON-LD (2026-12-16): solo datos reales — organización, ofertas
 * con los precios vigentes y las preguntas frecuentes reales de la
 * home. Sin ratings, reseñas ni cifras inventadas. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Grow Business Platform",
      url: "https://crypto-investor-web.onrender.com",
      slogan: "Learn. Create. Invest. Grow.",
      founder: { "@type": "Person", name: "Rubén Navarrete" },
      description:
        "Plataforma educativa para emprendedores: academia, simulación de inversión con dinero virtual y gestión de negocio en un solo lugar.",
    },
    {
      "@type": "WebSite",
      name: "Grow Business Platform",
      url: "https://crypto-investor-web.onrender.com",
      inLanguage: ["es", "en"],
    },
    {
      "@type": "Offer",
      name: "Plan Esencial",
      price: "19",
      priceCurrency: "USD",
      url: "https://crypto-investor-web.onrender.com/planes",
      description: "Suscripción mensual con 14 días de prueba gratis, sin cobro automático.",
    },
    {
      "@type": "Offer",
      name: "Plan Crecimiento",
      price: "49",
      priceCurrency: "USD",
      url: "https://crypto-investor-web.onrender.com/planes",
      description: "Suscripción mensual con 14 días de prueba gratis, sin cobro automático.",
    },
    {
      "@type": "Offer",
      name: "Plan Negocio Total",
      price: "99",
      priceCurrency: "USD",
      url: "https://crypto-investor-web.onrender.com/planes",
      description: "Suscripción mensual con 14 días de prueba gratis, sin cobro automático.",
    },
    {
      "@type": "Offer",
      name: "Diplomado de Inteligencia Artificial",
      price: "49.99",
      priceCurrency: "USD",
      url: "https://crypto-investor-web.onrender.com/tienda/diplomado-inteligencia-artificial",
      description:
        "Pago único. Incluye certificado de finalización (no es un título acreditado).",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "¿Se usa dinero real?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Invertir es simulación con saldos virtuales y el trading real está apagado.",
          },
        },
        {
          "@type": "Question",
          name: "¿Quién está detrás de la plataforma?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Rubén Navarrete, emprendedor y estratega de marketing, fundador de Grow Business Platform en Ontario, California.",
          },
        },
        {
          "@type": "Question",
          name: "¿Pago único o mensual?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Tú eliges: el Diplomado y los manuales son de pago único y quedan tuyos; el sistema es un plan mensual con 14 días gratis y sin cobro automático.",
          },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <RootGate landing={<Landing />} />
    </>
  );
}
