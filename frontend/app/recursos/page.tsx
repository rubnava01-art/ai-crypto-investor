import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { RecursosSection } from "../../components/RecursosSection";
import { Footer } from "../../components/Footer";

/** Página pública /recursos (2026-12-06). Mismo patrón que
 * /herramientas: SIN ModuleShell (redirigiría a /login sin token),
 * PublicNav + Footer, contenido SSR (el componente es de cliente solo
 * por el picker, el filtro, el buscador y la calculadora, pero el
 * catálogo se renderiza en el servidor). El título es h1 (SEO). */

export async function generateMetadata(): Promise<Metadata> {
  // generateMetadata corre en el servidor: el idioma se resuelve en el
  // cliente, así que el título/descripción usan el español por defecto
  // (mismo criterio que el resto de páginas públicas, sin metadata i18n).
  const { dictEs } = await import("../../lib/i18n/es");
  const r = dictEs.recursos;
  return {
    title: r.pageMetaTitle,
    description: r.pageMetaDesc,
  };
}

export default async function RecursosPage() {
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <RecursosSection headingLevel="h1" />
      </main>
      <Footer />
    </div>
  );
}
