import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { TiendaStorefront } from "../../components/TiendaStorefront";
import { Footer } from "../../components/Footer";
import { tiendaApi, TIENDA_REVALIDATE_S } from "../../lib/api/tienda";
import type { TiendaProduct } from "../../lib/api/types";
import { shareMetadata } from "../../lib/seo";

/** Escaparate público /tienda (2026-12-03). SIN ModuleShell: esa
 * envoltura redirige a /login sin token y mataría la página para
 * visitantes y buscadores — mismo patrón que /herramientas y /planes:
 * PublicNav + Footer. El título es h1 (SEO) dentro de
 * TiendaStorefront.
 *
 * Catálogo en el HTML (2026-12-17, tráfico Instagram/ManyChat): la
 * página pide la lista en servidor con ISR de 300 s y la pasa como
 * initialItems, así el primer pintado ya trae los productos (antes:
 * cáscara + skeleton + JS + API ≈ 1,8–2,8 s hasta verlos). Si la API
 * no responde al generar, initialItems va vacío y el cliente carga
 * con su reintento de siempre — la página nunca depende de la API
 * para pintar. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../lib/i18n/es");
  const r = dictEs.tienda;
  return shareMetadata({
    title: r.pageMetaTitle,
    description: r.pageMetaDesc,
    path: "/tienda",
  });
}

export default async function TiendaPage() {
  let initialItems: TiendaProduct[] | null = null;
  try {
    initialItems = await tiendaApi.listProducts({
      revalidate: TIENDA_REVALIDATE_S,
    });
  } catch {
    initialItems = null;
  }
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 pt-6 outline-none sm:px-6 sm:pt-8">
        <TiendaStorefront initialItems={initialItems} />
      </main>
      <Footer />
    </div>
  );
}
