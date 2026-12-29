import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { GeneradorIdeasPanel } from "../../../components/GeneradorIdeasPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/generador-ideas-app (2026-12-28,
 * orden de Rubén): cuestionario -> 3 ideas + misión al día, 100 %
 * navegador, sin cuenta. Sin promesas de ingresos. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.generadorIdeas;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/generador-ideas-app",
  });
}

export default function GeneradorIdeasPage() {
  const e = dictEs.generadorIdeas;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6"><h1 className="premium-h1">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <GeneradorIdeasPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
