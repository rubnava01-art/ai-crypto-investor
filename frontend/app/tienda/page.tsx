import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { TiendaStorefront } from "../../components/TiendaStorefront";
import { Footer } from "../../components/Footer";
import { shareMetadata } from "../../lib/seo";

/** Escaparate público /tienda (2026-12-03). SIN ModuleShell: esa
 * envoltura redirige a /login sin token y mataría la página para
 * visitantes y buscadores — mismo patrón que /herramientas y /planes:
 * PublicNav + Footer, contenido en cliente (la lista viene del API
 * público, sin sesión). El título es h1 (SEO) dentro de
 * TiendaStorefront. */
export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../lib/i18n/es");
  const r = dictEs.tienda;
  return shareMetadata({
    title: r.pageMetaTitle,
    description: r.pageMetaDesc,
    path: "/tienda",
  });
}

export default function TiendaPage() {
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 pt-6 outline-none sm:px-6 sm:pt-8">
        <TiendaStorefront />
      </main>
      <Footer />
    </div>
  );
}
