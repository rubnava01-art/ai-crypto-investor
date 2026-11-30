import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { EnviosPanel } from "../../../components/EnviosPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";

/** Página pública /herramientas/envios (Envíos, Fase 2 Nivel 1, 2026-11-25).
 * SIN ModuleShell: esa envoltura redirige a /login sin token y mataría la
 * página para visitantes. Como /herramientas y /contacto: PublicNav +
 * Footer. El módulo es 100 % simulación (cifras de ejemplo, sin dinero
 * real, sin guardar datos): no pide sesión ni toca el backend. */
export async function generateMetadata(): Promise<Metadata> {
  // generateMetadata corre en el servidor: el idioma se resuelve en el
  // cliente, así que el título/descripción usan el español por defecto
  // (mismo criterio que el resto de páginas públicas, sin metadata i18n).
  const { dictEs } = await import("../../../lib/i18n/es");
  const v = dictEs.envios;
  return {
    title: v.pageMetaTitle,
    description: v.pageMetaDesc,
  };
}

export default function EnviosPage() {
  // Título h1 en el servidor (español por defecto, mismo criterio que
  // la metadata); el panel traduce el resto en cliente.
  const v = dictEs.envios;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {v.pageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {v.pageSubtitle}
        </p>
        <div className="mt-5">
          <EnviosPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
