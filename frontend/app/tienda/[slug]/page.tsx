import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicNav } from "../../../components/PublicNav";
import { TiendaDetail } from "../../../components/TiendaDetail";
import { Footer } from "../../../components/Footer";
import { ApiError } from "../../../lib/api/client";
import { tiendaApi } from "../../../lib/api/tienda";
import type { TiendaProduct } from "../../../lib/api/types";
import { shareMetadata, OG_IMAGE } from "../../../lib/seo";
import { DIPLOMADO_OG } from "../../../lib/productImages";

/** Detalle público /tienda/[slug] (2026-12-03). Página de servidor,
 * force-dynamic: los slugs viven en el API (el catálogo lo gestiona el
 * admin), así que no se pueden pre-renderizar en el build ni listar en
 * generateStaticParams. Slug desconocido → notFound() (patrón del repo,
 * rutas/[slug]): se renderiza app/not-found.tsx. Un fallo distinto de
 * 404 (API caída) no se disfraza de 404: sube al error boundary de la
 * app. La metadata SEO usa seo_title/seo_description del producto. */
export const dynamic = "force-dynamic";

async function loadProduct(slug: string): Promise<TiendaProduct | null> {
  try {
    return await tiendaApi.getProduct(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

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
    const all = await tiendaApi.listProducts({ category: product.category });
    related = all.filter((p) => p.slug !== product.slug).slice(0, 4);
  } catch {
    related = [];
  }
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 pt-6 outline-none sm:px-6 sm:pt-8">
        <TiendaDetail product={product} related={related} />
      </main>
      <Footer />
    </div>
  );
}
