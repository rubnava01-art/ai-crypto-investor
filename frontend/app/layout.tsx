import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "../lib/i18n";
import { Analytics } from "../lib/analytics";
import { AsistenteChatLazy } from "../components/AsistenteChatLazy";
import { UtmCapture } from "../components/UtmCapture";

// Gestión SEO 2026-11-03 (reel Peter Lead: servicios + nombre del
// negocio en los títulos; contenido con términos que la gente busca).
// Sin promesas de rentabilidad: la inversión es en simulación.
// Fase 3 mejoras-v1, tarea 3: título de la raíz acortado a 49 caracteres
// (antes 87; el límite para que no se corte en resultados es 60) y
// datos estructurados JSON-LD (Organization + WebSite; sin ItemList de
// herramientas: no hay páginas por herramienta — [slug] da 404 a
// propósito, ver app/herramientas/page.tsx; el FAQPage del
// pack SEO vive en app/herramientas/page.tsx).
// Mensaje unificado (Fase 3 mejoras-v1, tarea 4): la descripción de
// aquí y el subtítulo de la landing dicen lo mismo — los cuatro
// pilares, incluido NEST Forge AI:
//   - Meta description: este metadata (+ OG/Twitter) y app/page.tsx.
//   - Subtítulo visible: lib/i18n/es.ts y en.ts, clave landing.subtitle
//     (lo renderiza components/Hero.tsx vía components/Landing.tsx).
// Si cambia uno, cambia el otro. README.md es documentación de
// desarrollo (historia del repo), no texto de presentación: no se toca.
// lib/novedades.ts son noticias del sistema, no el resumen.
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

// JSON-LD (Fase 3 mejoras-v1, tarea 3): solo datos reales — nombre, URL
// y logo de la plataforma. Sin ItemList: las herramientas no tienen
// páginas propias ([slug] da 404 a propósito — ver
// app/herramientas/page.tsx). El pack SEO de herramientas
// (Gemini 2026-11-26) vive como claves i18n y su FAQPage JSON-LD está
// en app/herramientas/page.tsx, no aquí.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Grow Business Platform",
      url: "https://crypto-investor-web.onrender.com",
      logo: "https://crypto-investor-web.onrender.com/icon.svg",
    },
    {
      "@type": "WebSite",
      name: "Grow Business Platform",
      url: "https://crypto-investor-web.onrender.com",
      inLanguage: "es-MX",
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://crypto-investor-web.onrender.com"),
  title: "Grow Business Platform — Gestiona tu negocio con IA",
  description:
    "43 herramientas y formación práctica para administrar, vender y ordenar tu negocio con IA. 14 días gratis, sin tarjeta y sin cobro automático.",
  alternates: { canonical: "https://crypto-investor-web.onrender.com/" },
  // Favicon derivado del logo del proyecto (Fase 4, 2026-11-23):
  // icon.svg es el propio nest-logo.svg; favicon.png es su raster 180×180.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.svg",
    apple: [{ url: "/favicon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Grow Business Platform — Gestiona tu negocio con IA",
    description:
      "43 herramientas y formación práctica para administrar, vender y ordenar tu negocio con IA. 14 días gratis, sin tarjeta y sin cobro automático.",
    url: "https://crypto-investor-web.onrender.com",
    siteName: "Grow Business Platform",
    locale: "es_MX",
    type: "website",
    // og.jpg 1200×630 (2026-12-17): arte Canva de la escalera de luz +
    // sin métricas inventadas.
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Grow Business Platform — Gestiona tu negocio con inteligencia artificial",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Grow Business Platform — Gestiona tu negocio con IA",
    description:
      "43 herramientas y formación práctica para administrar, vender y ordenar tu negocio con IA. 14 días gratis, sin tarjeta y sin cobro automático.",
    images: ["/og.jpg"],
  },
  // Verificación de Search Console: solo se emite si el dueño define
  // NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION con el código de Google.
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export const viewport: Viewport = {
  // Color de la barra del navegador móvil: mismo #030712 del fondo,
  // para que la app no parpadee en blanco al abrirla (optimización
  // 2026-11-06; sin cambios de UI ni textos nuevos).
  themeColor: "#030712",
  colorScheme: "dark",
};

// F-1 (2026-11-14, Agente 2): Inter autoalojada con next/font/google
// (parte de Next, sin dependencias nuevas): los woff2 se sirven desde
// /_next/static, sin peticiones a Google en runtime. Estética
// 2026-12-03: Plus Jakarta Sans retirada, una sola tipografía. Antes
// la pila solo se declaraba en globals.css y el 100 %
// de los usuarios veía el fallback del sistema (0 @font-face).
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  // Velocidad #137: sin preload de la fuente (48,260 B br en vivo):
  // el texto pinta con fallback ajustado y Inter entra con swap,
  // sin competir con HTML/CSS/hero en el primer pintado.
  preload: false,
  variable: "--font-inter",
});
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`dark ${inter.variable}`}>
      <body className="min-h-dvh bg-fintech-bg text-zinc-100 antialiased">
        {/* #135: preconnect al API (Render) para que login/muestra no
            paguen DNS+TLS en el primer toque; sin datos ni cookies. */}
        <link rel="preconnect" href="https://crypto-investor-api.onrender.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://crypto-investor-api.onrender.com" />
        <link rel="dns-prefetch" href="https://square.link" />
        {/* Sin pantalla de arranque a pantalla completa (2026-12-15):
            el BootShell tapaba el HTML inicial con "Cargando…" hasta
            hidratar y en el iPhone de Rubén la raíz se veía vacía
            ("ahora no sale nada"). El contenido SSR (la bienvenida en
            /) pinta primero; cada ruta conserva sus propios estados
            de carga sin tapar la pantalla. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Analytics />
        <UtmCapture />
        <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-zinc-900 focus:px-4 focus:py-2">Saltar al contenido</a>
        <LanguageProvider>
          <div id="contenido">{children}</div>
          <AsistenteChatLazy />
        </LanguageProvider>
      </body>
    </html>
  );
}
