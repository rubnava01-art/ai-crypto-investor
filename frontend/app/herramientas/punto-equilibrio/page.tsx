import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { PuntoEquilibrioPanel } from "../../../components/PuntoEquilibrioPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";

/** Página pública /herramientas/punto-equilibrio (punto de equilibrio, 2026-12-11).
 * SIN ModuleShell: esa envoltura redirige a /login sin token y mataría la
 * página para visitantes. Como /herramientas/envios: PublicNav + Footer.
 * La herramienta es 100 % navegador (sin cuenta, sin guardar datos). */
export async function generateMetadata(): Promise<Metadata> {
  // generateMetadata corre en el servidor: el idioma se resuelve en el
  // cliente, así que el título/descripción usan el español por defecto
  // (mismo criterio que el resto de páginas públicas, sin metadata i18n).
  const { dictEs } = await import("../../../lib/i18n/es");
  const h = dictEs.herramientas;
  return {
    title: h.puntoEquilibrioPageMetaTitle,
    description: h.puntoEquilibrioPageMetaDesc,
  };
}

export default function PuntoEquilibrioPage() {
  // Título h1 en el servidor (español por defecto, mismo criterio que
  // la metadata); el panel traduce el resto en cliente.
  const h = dictEs.herramientas;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {h.puntoEquilibrioTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {h.puntoEquilibrioPageSubtitle}
        </p>
        <div className="mt-5">
          <PuntoEquilibrioPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
