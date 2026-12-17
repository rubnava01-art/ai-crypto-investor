import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { FounderSection } from "../../components/FounderSection";
import { Footer } from "../../components/Footer";

/** Página pública /sobre-el-fundador (narrativa 2026-12-16): «Sobre el
 * fundador» con la historia completa, formación, publicaciones y
 * experiencia reales de Rubén Navarrete. Mismo patrón que /aprende:
 * SIN ModuleShell, PublicNav + Footer, contenido SSR. El título es
 * h1 (SEO). */
export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../lib/i18n/es");
  const f = dictEs.fundador;
  return {
    alternates: {
      canonical: "https://crypto-investor-web.onrender.com/sobre-el-fundador",
      languages: { es: "https://crypto-investor-web.onrender.com/sobre-el-fundador", en: "https://crypto-investor-web.onrender.com/sobre-el-fundador", "x-default": "https://crypto-investor-web.onrender.com/sobre-el-fundador" },
    },
    title: f.pageMetaTitle,
    description: f.pageMetaDesc,
  };
}

export default function FundadorPage() {
  return (
    <div className="min-h-dvh bg-[#070B14] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <FounderSection />
      </main>
      <Footer />
    </div>
  );
}
