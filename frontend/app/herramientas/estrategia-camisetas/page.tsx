import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { EstrategiaCamisetasPanel } from "../../../components/EstrategiaCamisetasPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/estrategia-camisetas (2026-12-30,
 * orden de Rubén): calculadora de costo/margen + estrategia de venta
 * de camisetas, 100 % navegador, sin cuenta. Sin promesas de ventas. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.estrategiaCamisetas;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/estrategia-camisetas",
  });
}

export default function EstrategiaCamisetasPage() {
  const e = dictEs.estrategiaCamisetas;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6"><h1 className="premium-h1">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <EstrategiaCamisetasPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
