import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { VerificadorGrantsPanel } from "../../../components/VerificadorGrantsPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/verificador-grants-usa (Grants USA,
 * 2026-12-20): verificador de elegibilidad con razones y
 * calculadora STEP/Façade/ETP. SIN ModuleShell: PublicNav + Footer.
 * Todo corre en el navegador. */
export async function generateMetadata(): Promise<Metadata> {
  const g = dictEs.grantsUsa;
  return shareMetadata({
    title: g.vPageMetaTitle,
    description: g.vPageMetaDesc,
    path: "/herramientas/verificador-grants-usa",
  });
}

export default function VerificadorGrantsUsaPage() {
  const g = dictEs.grantsUsa;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {g.verificadorTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {g.vPageSubtitle}
        </p>
        <div className="mt-5">
          <VerificadorGrantsPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
