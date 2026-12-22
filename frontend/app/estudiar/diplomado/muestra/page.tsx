import type { Metadata } from "next";
import { MuestraDiplomadoPanel } from "../../../../components/MuestraDiplomadoPanel";
import { shareMetadata, SITE_URL } from "../../../../lib/seo";

// SEO compartir (2026-12-22): canonical/OG/Twitter propios de la
// muestra (antes heredaba los de la home) con el arte del Diplomado.
// El enlace compartido puede traer ?code=… para auto-desbloquear;
// el canonical sigue siendo la ruta limpia sin código.
export const metadata: Metadata = shareMetadata({
  title: "Muestra gratuita del Módulo 1 · Diplomado de IA · Grow Business Platform",
  description:
    "Prueba el Módulo 1 completo del Diplomado de Inteligencia Artificial con un código especial, antes de comprar. Muestra de 1 de 6 módulos, sin certificado.",
  path: "/estudiar/diplomado/muestra",
  image: "/diplomado-og.jpg",
  imageAlt: "Diplomado de Inteligencia Artificial — Grow Business Platform",
});

// JSON-LD Course (2026-12-22): solo datos reales y visibles en la
// página — el Diplomado completo (6 módulos, 24 lecciones,
// certificado de finalización verificable con QR) y su precio único
// $49.99 USD, el mismo del CTA de compra de la muestra. La
// descripción aclara que ESTA página es la muestra del Módulo 1, sin
// certificado, y que no es un título acreditado ni promete empleo o
// ingresos. Sin aggregateRating ni reseñas: no hay ninguna real que
// declarar. La ficha /tienda/diplomado-inteligencia-artificial emite
// el mismo Course con su URL canónica y el precio de la ficha.
const courseJsonLd = {
  "@context": "https://schema.org",
  "@type": "Course",
  name: "Diplomado de Inteligencia Artificial",
  description:
    "Muestra gratuita del Módulo 1 (1 de 6 módulos, sin certificado) del Diplomado de Inteligencia Artificial: el programa completo son 6 módulos y 24 lecciones con certificado de finalización verificable con QR. No es un título acreditado ni promete empleo o ingresos.",
  url: `${SITE_URL}/estudiar/diplomado/muestra`,
  image: `${SITE_URL}/diplomado-og.jpg`,
  provider: {
    "@type": "Organization",
    name: "Grow Business Platform",
    url: SITE_URL,
  },
  offers: {
    "@type": "Offer",
    price: "49.99",
    priceCurrency: "USD",
    url: `${SITE_URL}/tienda/diplomado-inteligencia-artificial`,
  },
};

export default function MuestraDiplomadoPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />
      <MuestraDiplomadoPanel />
    </>
  );
}
