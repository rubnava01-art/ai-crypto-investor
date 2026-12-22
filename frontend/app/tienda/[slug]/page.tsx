import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicNav } from "../../../components/PublicNav";
import { TiendaDetail } from "../../../components/TiendaDetail";
import { Footer } from "../../../components/Footer";
import { ApiError } from "../../../lib/api/client";
import { tiendaApi, TIENDA_REVALIDATE_S } from "../../../lib/api/tienda";
import type { TiendaProduct } from "../../../lib/api/types";
import { shareMetadata, OG_IMAGE, SITE_URL } from "../../../lib/seo";
import { DIPLOMADO_OG } from "../../../lib/productImages";

/** Detalle público /tienda/[slug] (2026-12-03).
 *
 * ISR (2026-12-17, tráfico Instagram/ManyChat): antes era
 * force-dynamic y cada visita pagaba la API (~1,1–1,5 s solo el
 * HTML). Ahora la ficha se regenera cada 300 s: los slugs conocidos
 * se pre-renderizan en el build y un slug nuevo se genera en su
 * primera visita y queda cacheado (dynamicParams por defecto). Si
 * la API no responde en el build, generateStaticParams devuelve []
 * y la ruta sigue funcionando bajo demanda — el build nunca depende
 * de la API. Slug desconocido → notFound(); un fallo distinto de
 * 404 en la primera generación sube al error boundary (con ISR, una
 * regeneración fallida conserva la última versión buena). La
 * metadata SEO usa seo_title/seo_description del producto. */
export const revalidate = 300;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const products = await tiendaApi.listProducts({
      revalidate: TIENDA_REVALIDATE_S,
    });
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

// React cache(): metadata y página comparten una sola llamada por
// petición (antes el producto se pedía dos veces en serie).
const loadProduct = cache(async (slug: string): Promise<TiendaProduct | null> => {
  try {
    return await tiendaApi.getProduct(slug, { revalidate: TIENDA_REVALIDATE_S });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { dictEs } = await import("../../../lib/i18n/es");
  const r = dictEs.tienda;
  const fallback: Metadata = { title: r.pageMetaTitle, description: r.pageMetaDesc };
  let product: TiendaProduct | null = null;
  try {
    product = await loadProduct(slug);
  } catch {
    return fallback;
  }
  if (!product) return fallback;
  // Link compartible (2026-12-17): canonical de la ficha + OG/Twitter
  // con imagen de marca; el Diplomado comparte su propio arte Canva
  // 1200×630 para que el enlace corto /diplomado se vea profesional.
  const isDiplomado = product.slug === "diplomado-inteligencia-artificial";
  return shareMetadata({
    title: product.seo_title || `${product.name} | Grow Business Platform`,
    description: product.seo_description || product.description || r.pageMetaDesc,
    path: `/tienda/${product.slug}`,
    image: isDiplomado ? DIPLOMADO_OG : OG_IMAGE,
    imageAlt: isDiplomado
      ? "Diplomado de Inteligencia Artificial — Grow Business Platform"
      : `${product.name} — Grow Business Platform`,
  });
}

export default async function TiendaDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();
  // Relacionados: misma categoría, sin el propio artículo, solo activos
  // (la lista pública ya filtra por activo). Si la lista falla, el
  // detalle sigue: relacionados vacíos, no página rota.
  let related: TiendaProduct[] = [];
  try {
    const all = await tiendaApi.listProducts({
      category: product.category,
      revalidate: TIENDA_REVALIDATE_S,
    });
    related = all.filter((p) => p.slug !== product.slug).slice(0, 4);
  } catch {
    related = [];
  }
  // JSON-LD Course (2026-12-22) SOLO en la ficha del Diplomado:
  // datos reales y visibles — 6 módulos, 24 lecciones, certificado
  // de finalización verificable con QR (no título acreditado ni
  // promesa de empleo/ingresos) y la oferta con el MISMO precio que
  // muestra la ficha (price_cents de la API; semilla $49.99 USD), así
  // el schema nunca diverge del precio visible. Sin aggregateRating
  // ni reseñas inventadas. La muestra emite el mismo Course.
  const courseJsonLd =
    product.slug === "diplomado-inteligencia-artificial"
      ? {
          "@context": "https://schema.org",
          "@type": "Course",
          name: "Diplomado de Inteligencia Artificial",
          description:
            "Diplomado de Inteligencia Artificial: 6 módulos y 24 lecciones con certificado de finalización verificable con QR. No es un título acreditado ni promete empleo o ingresos.",
          url: `${SITE_URL}/tienda/diplomado-inteligencia-artificial`,
          image: `${SITE_URL}/diplomado-og.jpg`,
          provider: {
            "@type": "Organization",
            name: "Grow Business Platform",
            url: SITE_URL,
          },
          ...(product.price_cents !== null
            ? {
                offers: {
                  "@type": "Offer",
                  price: (product.price_cents / 100).toFixed(2),
                  priceCurrency: product.currency,
                  url: `${SITE_URL}/tienda/diplomado-inteligencia-artificial`,
                },
              }
            : {}),
        }
      : null;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      {courseJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
        />
      )}
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope premium-ficha mx-auto max-w-6xl px-4 pb-4 pt-6 outline-none sm:px-6 sm:pt-8" data-canva-slot="diplomado-banner">
        <TiendaDetail product={product} related={related} />
      </main>
      <Footer />
    </div>
  );
}
