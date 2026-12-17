import type { Metadata } from "next";

// Link compartible optimizado (2026-12-17, orden de Rubén: «optimiza
// el link»): cada página pública emite canonical limpio, Open Graph
// y Twitter Card completos con la imagen de marca 1200×630, para
// que el enlace se vea profesional al compartirlo en WhatsApp,
// Threads e Instagram. La imagen por defecto es /og.jpg (arte
// Canva + promesa honesta); el Diplomado usa su propia /diplomado-og.jpg.

export const SITE_URL = "https://crypto-investor-web.onrender.com";
export const OG_IMAGE = "/og.jpg";
export const OG_ALT = "Grow Business Platform — Simulación, sin dinero real";

export function shareMetadata({
  title,
  description,
  path,
  image = OG_IMAGE,
  imageAlt = OG_ALT,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
}): Metadata {
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: { es: url, en: url, "x-default": url },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Grow Business Platform",
      locale: "es_MX",
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
