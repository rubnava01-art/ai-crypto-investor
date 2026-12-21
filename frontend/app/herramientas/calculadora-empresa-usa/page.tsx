import type { Metadata } from "next";
import Link from "next/link";
import { PublicNav } from "../../../components/PublicNav";
import { CalculadoraLlcPanel } from "../../../components/CalculadoraLlcPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/calculadora-empresa-usa
 * (Pack Empresa USA, 2026-12-20): costo real de una LLC por estado
 * con tarifas oficiales verificadas. SIN ModuleShell: PublicNav +
 * Footer. Todo corre en el navegador. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.empresaUsa;
  return shareMetadata({
    title: e.calcPageMetaTitle,
    description: e.calcPageMetaDesc,
    path: "/herramientas/calculadora-empresa-usa",
  });
}

export default function CalculadoraEmpresaUsaPage() {
  const e = dictEs.empresaUsa;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {e.calcTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {e.calcPageSubtitle}
        </p>
        <div className="mt-5">
          <CalculadoraLlcPanel />
        </div>
        <p className="mt-4">
          <Link className="text-sm font-medium text-amber-300 underline" href="/herramientas/empresa-usa">
            {e.calcRutaCta}
          </Link>
        </p>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-slate-400">{e.descargo}</p>
      </main>
      <Footer />
    </div>
  );
}
