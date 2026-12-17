import type { Metadata } from "next";
import { PublicNav } from "../../components/PublicNav";
import { HerramientasSection } from "../../components/HerramientasSection";
import { PlatformGuide } from "../../components/PlatformGuide";
import { Footer } from "../../components/Footer";
import { herramientasFaqJsonLd } from "../../lib/herramientasSeo";

/** Página pública /herramientas (TBT-Herramientas, FASE 2, C-1, 2026-11-24).
 * SIN ModuleShell: esa envoltura redirige a /login sin token y mataría la
 * página para visitantes y buscadores. Como la landing y /contacto:
 * PublicNav + Footer, contenido SSR (el componente es de cliente solo
 * por el filtro y el buscador, pero la lista de herramientas se
 * renderiza en el servidor). El título es h1 (SEO); en la landing el
 * mismo componente usa h2. En móvil, el cierre y el footer quedan
 * por encima del CTA sticky de la landing: esta página no monta ese
 * sticky (vive en <Landing />), y el FAB del Asistente queda en
 * bottom-20 en móvil, sin tapar el contenido. */

export async function generateMetadata(): Promise<Metadata> {
  // generateMetadata corre en el servidor: el idioma se resuelve en el
  // cliente, así que el título/descripción usan el español por defecto
  // (mismo criterio que el resto de páginas públicas, sin metadata i18n).
  const { dictEs } = await import("../../lib/i18n/es");
  const h = dictEs.herramientas;
  return {
    alternates: {
      canonical: "https://crypto-investor-web.onrender.com/herramientas",
      languages: {
        es: "https://crypto-investor-web.onrender.com/herramientas",
        en: "https://crypto-investor-web.onrender.com/herramientas",
        "x-default": "https://crypto-investor-web.onrender.com/herramientas",
      },
    },
    title: h.pageMetaTitle,
    description: h.pageMetaDesc,
  };
}

export default async function HerramientasPage() {
  // FAQPage JSON-LD (pack SEO herramientas, Gemini 2026-11-26): las 26
  // preguntas/respuestas del pack, en español (mismo criterio que
  // generateMetadata: el idioma se resuelve en el cliente). Las claves
  // viven en i18n (herramientas.<id>SeoFaqQ/SeoFaqA); los títulos y
  // descripciones SEO por herramienta (SeoTitle/SeoDesc) quedan
  // reservados para las futuras páginas [slug] — hoy no hay páginas
  // por herramienta a las que asignarlos ([slug] da 404 a propósito).
  const { dictEs } = await import("../../lib/i18n/es");
  const faqJsonLd = herramientasFaqJsonLd(dictEs.herramientas);
  return (
    <div className="min-h-dvh bg-[#030712] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <PublicNav />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-4 outline-none sm:px-6">
        <HerramientasSection headingLevel="h1" />
        {/* Guía de la plataforma (2026-12-15, home breve de Rubén):
            módulos con mini-paneles, seguridad, IA, etapas, cómo
            empezar y el FAQ completo, movidos desde la home a Tools
            sin perder contenido. */}
        <PlatformGuide />
      </main>
      <Footer />
    </div>
  );
}
