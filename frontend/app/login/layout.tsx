import type { Metadata } from "next";

// Metas propias de /login (Fase 4, 2026-11-23): la página es "use
// client", así que el metadata vive en este layout de servidor.
// Master 2026-12-18: noindex (una pantalla de acceso no compite
// en buscadores), Twitter Card y descripción con la prueba
// honesta de 14 días en vez de «trading sin riesgo».
export const metadata: Metadata = {
  title: "Entrar o crear cuenta — Grow Business Platform",
  description:
    "Inicia sesión o crea tu cuenta gratis: 14 días de prueba, sin tarjeta y sin cobro automático. Invertir es simulación con dinero virtual.",
  alternates: { canonical: "https://crypto-investor-web.onrender.com/login" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Entrar o crear cuenta — Grow Business Platform",
    description:
      "Crea tu cuenta gratis y entra a practicar inversión en simulación, estudiar y gestionar tu negocio.",
    url: "https://crypto-investor-web.onrender.com/login",
    locale: "es_MX",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Grow Business Platform — Simulación, sin dinero real" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Entrar o crear cuenta — Grow Business Platform",
    description:
      "Crea tu cuenta gratis y entra a practicar inversión en simulación, estudiar y gestionar tu negocio.",
    images: ["/og.jpg"],
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
