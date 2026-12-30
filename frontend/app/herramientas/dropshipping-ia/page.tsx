import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { DropshippingIaPanel } from "../../../components/DropshippingIaPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/dropshipping-ia (2026-12-30):
 * márgenes, bundles, ángulos, copy, guiones UGC y prompts por
 * plantillas en el navegador. Sin promesas de ventas. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.dropshippingIa;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/dropshipping-ia",
  });
}

export default function DropshippingIaPage() {
  const e = dictEs.dropshippingIa;
  return (
    <div className="min-h-dvh bg-[#070b14] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6"><h1 className="premium-h1">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <DropshippingIaPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
