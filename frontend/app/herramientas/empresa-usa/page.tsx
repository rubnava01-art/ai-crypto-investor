import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PublicNav } from "../../../components/PublicNav";
import { EmpresaUsaPanel } from "../../../components/EmpresaUsaPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";
import { PASOS_EMPRESA_USA } from "../../../lib/empresaUsa";

/** Página pública /herramientas/empresa-usa (Pack Empresa USA,
 * 2026-12-20, orden de Rubén: pack gratuito como imán de registro).
 * SIN ModuleShell: PublicNav + Footer como el resto de herramientas
 * públicas. La ruta de 7 pasos y la checklist corren en el
 * navegador; el PDF de la checklist exige sesión (session-only).
 * JSON-LD HowTo con los mismos 7 pasos visibles en la página
 * (nada invisible para buscadores). */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.empresaUsa;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/empresa-usa",
  });
}

export default function EmpresaUsaPage() {
  const e = dictEs.empresaUsa;
  const howToJsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: e.title,
    description: e.pageMetaDesc,
    step: PASOS_EMPRESA_USA.map((paso) => ({
      "@type": "HowToStep",
      name: e[paso.titleKey],
      text: e[paso.descKey],
    })),
  };
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6" data-canva-slot="empresa-usa" style={{ "--premium-banner-image": "url(/premium-empresa.webp)" } as CSSProperties}><h1 className="premium-h1">
          {e.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <EmpresaUsaPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
