import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PublicNav } from "../../../components/PublicNav";
import { GrantsUsaPanel } from "../../../components/GrantsUsaPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/grants-usa (Grants USA sin humo,
 * 2026-12-20, orden de Rubén: imán gratuito). SIN ModuleShell:
 * PublicNav + Footer. Buscador, fichas verificadas, calendario y
 * guía anti-estafa en el navegador; la guía PDF exige sesión
 * (session-only). Enlazada desde Empresa USA y el catálogo. */
export async function generateMetadata(): Promise<Metadata> {
  const g = dictEs.grantsUsa;
  return shareMetadata({
    title: g.pageMetaTitle,
    description: g.pageMetaDesc,
    path: "/herramientas/grants-usa",
  });
}

export default function GrantsUsaPage() {
  const g = dictEs.grantsUsa;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6" data-canva-slot="grants-usa" style={{ "--premium-banner-image": "url(/premium-grants.webp)" } as CSSProperties}><h1 className="premium-h1">
          {g.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {g.subtitle}
        </p></div>
        <div className="mt-5">
          <GrantsUsaPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
