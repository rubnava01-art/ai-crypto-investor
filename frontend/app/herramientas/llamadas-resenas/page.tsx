import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { LlamadasResenasPanel } from "../../../components/LlamadasResenasPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/llamadas-resenas (2026-12-30): kit
 * manual de llamada perdida + reseña Google. Sin Twilio ni Square
 * conectados: nada se envía solo y nada se cobra aquí. */
export async function generateMetadata(): Promise<Metadata> {
  const e = dictEs.llamadasResenas;
  return shareMetadata({
    title: e.pageMetaTitle,
    description: e.pageMetaDesc,
    path: "/herramientas/llamadas-resenas",
  });
}

export default function LlamadasResenasPage() {
  const e = dictEs.llamadasResenas;
  return (
    <div className="min-h-dvh bg-[#070b14] text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="premium-scope mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <div className="premium-page-head mt-6"><h1 className="premium-h1">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {e.subtitle}
        </p></div>
        <div className="mt-5">
          <LlamadasResenasPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
