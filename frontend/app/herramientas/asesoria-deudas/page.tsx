import type { Metadata } from "next";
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
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="fintech-h1 pt-6">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {e.subtitle}
        </p>
        <div className="mt-5">
          <AsesoriaDeudasPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
