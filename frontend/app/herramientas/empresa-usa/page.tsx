import type { Metadata } from "next";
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
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {e.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {e.subtitle}
        </p>
        <div className="mt-5">
          <EmpresaUsaPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
