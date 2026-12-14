import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { PodcastPanel } from "../../../components/PodcastPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";

/** Página pública /herramientas/asesor-podcast (escaleta de podcast
 * desde una idea, 2026-12-14). SIN ModuleShell: esa envoltura
 * redirige a /login sin token y mataría la página para visitantes.
 * Como el resto de herramientas públicas: PublicNav + Footer.
 * Generador estructurado por reglas, 100 % navegador. */
export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../../lib/i18n/es");
  const h = dictEs.herramientas;
  return {
    title: h.podcastPageMetaTitle,
    description: h.podcastPageMetaDesc,
  };
}

export default function AsesorPodcastPage() {
  const h = dictEs.herramientas;
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="pt-6 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          {h.podcastTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {h.podcastPageSubtitle}
        </p>
        <div className="mt-5">
          <PodcastPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
