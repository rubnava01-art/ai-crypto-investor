import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { AprendeSection } from "../../components/AprendeSection";
import { Footer } from "../../components/Footer";

/** Página pública /aprende (lote D, 2026-12-16): conocimiento
 * básico gratis en 3 rutas cortas, sin registro. Mismo patrón que
 * /herramientas y /recursos: SIN ModuleShell, PublicNav + Footer,
 * contenido SSR. El título es h1 (SEO). */
export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../lib/i18n/es");
  const a = dictEs.aprende;
  return {
    alternates: {
      canonical: "https://crypto-investor-web.onrender.com/aprende",
      languages: { es: "https://crypto-investor-web.onrender.com/aprende", en: "https://crypto-investor-web.onrender.com/aprende", "x-default": "https://crypto-investor-web.onrender.com/aprende" },
    },
    title: a.pageMetaTitle,
    description: a.pageMetaDesc,
  };
}

export default function AprendePage() {
  return (
    <div className="min-h-dvh bg-[#070B14] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <AprendeSection headingLevel="h1" />
      </main>
      <Footer />
    </div>
  );
}
