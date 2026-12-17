// Constructor compartido de certificados de FINALIZACIÓN imprimibles
// (narrativa 2026-12-16, orden de Rubén: «que al final sí entregamos
// certificados»). Lo usan el Diplomado de IA (al 100% de lecciones) y
// cada curso de la Academia (al confirmar la finalización del
// contenido). Función pura: recibe textos i18n ya resueltos y devuelve
// el HTML imprimible completo. Todo texto del usuario se escapa.
//
// Honestidad: el certificado acredita la finalización del contenido en
// esta plataforma. La leyenda (certLegend / certLeyenda) viaja siempre
// en el documento: no es un título académico acreditado ni oficial y
// no promete empleo ni ingresos.

export function escaparHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export type CertificateTexts = {
  /** Título del documento, p. ej. «Certificado de Finalización». */
  title: string;
  /** «Grow Business Platform otorga el presente certificado a». */
  grants: string;
  /** «por haber completado satisfactoriamente». */
  completed: string;
  /** Encabezado de la lista de contenido completado. */
  includesLabel: string;
  /** Leyenda honesta de finalización (siempre presente). */
  legend: string;
};

export type CertificateInput = {
  lang: "es" | "en";
  /** Nombre de la persona (texto del usuario: se escapa). */
  name: string;
  /** Título del curso o programa completado. */
  courseTitle: string;
  /** Línea de detalle ya compuesta (p. ej. horas del Diplomado). */
  detailLine?: string;
  /** Contenido completado (módulos o títulos incluidos). */
  items?: string[];
  /** Línea de fecha ya compuesta con el locale correcto. */
  dateLine: string;
  texts: CertificateTexts;
};

/** HTML imprimible del certificado (se abre en ventana nueva y el
 * navegador ofrece imprimir/guardar como PDF). Sin recursos externos:
 * funciona sin conexión y no filtra datos a terceros. */
export function buildCertificateHtml(input: CertificateInput): string {
  const { lang, name, courseTitle, detailLine, items, dateLine, texts } = input;
  const itemsHtml =
    items && items.length > 0
      ? `<p><strong>${escaparHtml(texts.includesLabel)}:</strong></p><ul>${items
          .map((i) => `<li>${escaparHtml(i)}</li>`)
          .join("")}</ul>`
      : "";
  const detailHtml = detailLine ? `<p>${escaparHtml(detailLine)}</p>` : "";
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escaparHtml(texts.title)} — ${escaparHtml(courseTitle)}</title>
<style>body{font-family:Georgia,serif;margin:0;padding:48px;color:#18181b} .cert{border:3px solid #b45309;border-radius:16px;padding:48px;max-width:760px;margin:0 auto;text-align:center;background:#fffdf7} h1{font-size:32px;margin:0 0 8px} .marca{letter-spacing:2px;text-transform:uppercase;color:#b45309;font-size:13px} .nombre{font-size:30px;font-weight:bold;margin:20px 0 6px} .curso{font-size:20px;font-weight:bold;margin:12px 0 4px} ul{text-align:left;display:inline-block} .leyenda{margin-top:28px;font-size:12px;color:#52525b;border-top:1px solid #e4e4e7;padding-top:12px} @media print{body{padding:0}}</style></head>
<body><div class="cert"><p class="marca">Grow Business Platform</p><h1>${escaparHtml(texts.title)}</h1>
<p>${escaparHtml(texts.grants)}</p><p class="nombre">${escaparHtml(name)}</p>
<p>${escaparHtml(texts.completed)}</p><p class="curso">${escaparHtml(courseTitle)}</p>
${detailHtml}${itemsHtml}
<p>${escaparHtml(dateLine)}</p>
<p class="leyenda">${escaparHtml(texts.legend)}</p></div>
<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));</script></body></html>`;
}

/** Fecha del certificado en el locale del idioma activo. */
export function certificateDateLine(lang: "es" | "en", template: string, now: Date = new Date()): string {
  const fecha = now.toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return template.replace("{fecha}", fecha);
}
