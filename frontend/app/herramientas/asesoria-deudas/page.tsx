import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PublicNav } from "../../../components/PublicNav";
import { AsesoriaDeudasPanel } from "../../../components/AsesoriaDeudasPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/asesoria-deudas (2026-12-21, orden
 * de Rubén: herramienta gratuita, imán de registro como Empresa/
 * Grants USA). SIN ModuleShell: PublicNav + Footer como el resto de
 * herramientas públicas. La calculadora y la guía corren en el
 * navegador; el PDF del plan exige sesión (session-only).
 * Estimaciones educativas: sin promesas de resultados. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.asesoriaDeudas;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/asesoria-deudas",
  });
}

export default function AsesoriaDeudasPage() {
  const e = dictEs.asesoriaDeudas;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6" data-canva-slot="asesoria-deudas" style={{ "--premium-banner-image": "url(/premium-deudas.webp)" } as CSSProperties}><h1 className="premium-h1">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <AsesoriaDeudasPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
