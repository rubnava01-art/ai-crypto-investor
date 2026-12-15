import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { CalculadoraInteresPanel } from "../../../components/CalculadoraInteresPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";

/** Página pública /herramientas/calculadora-interes-compuesto
 * (2026-12-15, home breve de Rubén): la calculadora que antes vivía
 * en el héroe de la home tiene su página propia de herramienta,
 * pública y sin cuenta, como el resto de herramientas libres. SIN
 * ModuleShell: esa envoltura redirige a /login sin token y mataría
 * la página para visitantes. Como /herramientas/precio-venta:
 * PublicNav + Footer. La herramienta es 100 % navegador (sin
 * cuenta, sin guardar datos) y muestra un ejemplo hipotético, nunca
 * una promesa de ganancias. */
export async function generateMetadata(): Promise<Metadata> {
  // generateMetadata corre en el servidor: el idioma se resuelve en el
  // cliente, así que el título/descripción usan el español por defecto
  // (mismo criterio que el resto de páginas públicas, sin metadata i18n).
  const { dictEs } = await import("../../../lib/i18n/es");
  const h = dictEs.herramientas;
  return {
    title: h.calculadoraPageMetaTitle,
    description: h.calculadoraPageMetaDesc,
  };
}

export default function CalculadoraInteresPage() {
  // Título h1 en el servidor (español por defecto, mismo criterio que
  // la metadata); el panel traduce el resto en cliente.
  const h = dictEs.herramientas;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {dictEs.clases.calcTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {h.calculadoraPageSubtitle}
        </p>
        <div className="mt-5">
          <CalculadoraInteresPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
