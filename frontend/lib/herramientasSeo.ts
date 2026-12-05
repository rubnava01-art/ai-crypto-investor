// Pack SEO de herramientas (Gemini, 2026-11-26) — adaptador i18n → metadatos.
// Módulo PURO (sin React): lo consumen app/herramientas/page.tsx (JSON-LD
// FAQPage) y el test lib/herramientas.test.ts (límites de longitud).
//
// DISEÑO (ver frontend/app/herramientas/PENDIENTE.md): el catálogo
// lib/herramientas.ts NO tiene texto por herramienta y /herramientas/[slug]
// da 404 a propósito, así que NO hay páginas por herramienta a las que
// asignar estos títulos/descripciones. El pack vive como claves i18n
// (`herramientas.<id>SeoTitle|SeoDesc|SeoFaqQ|SeoFaqA` en es.ts/en.ts):
//   - SeoFaqQ/SeoFaqA: ya en uso — FAQPage JSON-LD de /herramientas.
//   - SeoTitle/SeoDesc: reservados para las futuras páginas por
//     herramienta; hoy solo los valida el test (≤60 / ≤160). No se
//     inventan páginas ni se tocan los títulos visibles de las tarjetas
//     (que siguen siendo <id>Desc/<id>Limit de HerramientasSection).
import { HERRAMIENTAS, type HerramientaId } from "./herramientas";

export interface HerramientaSeo {
  id: HerramientaId;
  seoTitle: string;
  seoDesc: string;
  faqQ: string;
  faqA: string;
}

/** Las 27 entradas del pack, en el orden del catálogo. `herramientas` es
 * la sección `herramientas` del diccionario (Record<string, string>). */
export function getHerramientasSeo(herramientas: Record<string, string>): HerramientaSeo[] {
  return HERRAMIENTAS.map((t) => ({
    id: t.id,
    seoTitle: herramientas[`${t.id}SeoTitle`] ?? "",
    seoDesc: herramientas[`${t.id}SeoDesc`] ?? "",
    faqQ: herramientas[`${t.id}SeoFaqQ`] ?? "",
    faqA: herramientas[`${t.id}SeoFaqA`] ?? "",
  }));
}

/** FAQPage JSON-LD (schema.org) con las 26 preguntas del pack. */
export interface FaqJsonLd {
  "@context": "https://schema.org";
  "@type": "FAQPage";
  mainEntity: {
    "@type": "Question";
    name: string;
    acceptedAnswer: { "@type": "Answer"; text: string };
  }[];
}

export function herramientasFaqJsonLd(herramientas: Record<string, string>): FaqJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: getHerramientasSeo(herramientas).map((s) => ({
      "@type": "Question",
      name: s.faqQ,
      acceptedAnswer: { "@type": "Answer", text: s.faqA },
    })),
  };
}
