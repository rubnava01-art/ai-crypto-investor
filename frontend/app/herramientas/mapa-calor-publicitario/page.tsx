import type { Metadata } from "next";
import { PublicNav } from "../../../components/PublicNav";
import { MapaCalorPanel } from "../../../components/MapaCalorPanel";
import { Footer } from "../../../components/Footer";
import { dictEs } from "../../../lib/i18n/es";
import { shareMetadata } from "../../../lib/seo";

/** Página pública /herramientas/mapa-calor-publicitario (mapa de
 * calor de atención para creativos, 2026-12-19). SIN ModuleShell:
 * esa envoltura redirige a /login sin token y mataría la página
 * para visitantes. Como el resto de herramientas públicas:
 * PublicNav + Footer. Todo corre en el navegador (estimación
 * algorítmica + eye-tracking con la cámara frontal); ningún
 * archivo se sube a un servidor. */
export async function generateMetadata(): Promise<Metadata> {
  const h = dictEs.herramientas;
  // SEO compartir (2026-12-22): canonical/OG/Twitter propios
  // (antes heredaba los de la home).
  return shareMetadata({
    title: h.mcPageMetaTitle,
    description: h.mcPageMetaDesc,
    path: "/herramientas/mapa-calor-publicitario",
  });
}

export default function MapaCalorPublicitarioPage() {
  const h = dictEs.herramientas;
  return (
    <div className="min-h-dvh bg-fintech-bg text-slate-100">
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <h1 className="fintech-h1 pt-6">
          {h.mapaCalorTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          {h.mcPageSubtitle}
        </p>
        <div className="mt-5">
          <MapaCalorPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
