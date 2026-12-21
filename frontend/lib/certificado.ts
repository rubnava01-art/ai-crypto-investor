// Constructor compartido de certificados de FINALIZACIÓN imprimibles
// (narrativa 2026-12-16; rediseño profesional 2026-12-21, orden de
// Rubén: fondo profesional con banda azul marino y marco dorado,
// logos NEST y RIV Goods, sello GROW, firma del fundador y
// verificación con QR). Diseño de referencia en Canva:
// https://canva.link/yygm3srh54tnfib (exportado en
// workspace/certificado-pro-2026-12-21/canva-certificado-fondo.png).
//
// Lo usan el Diplomado de IA, cada curso de la Academia y los
// recorridos de Clases. Función pura: recibe textos i18n ya resueltos
// y devuelve el HTML imprimible completo. Todo texto del usuario se
// escapa. El QR llega ya generado (qrSvgPara) para mantener el
// constructor síncrono y testeable.
//
// Honestidad: el certificado acredita la finalización del contenido
// en esta plataforma. La leyenda viaja siempre en el documento: no es
// un título académico acreditado ni oficial y no promete empleo ni
// ingresos. La vista previa de administrador lleva marca de agua y
// un QR de ejemplo marcado como no verificable: nunca finge una
// emisión real.

export function escaparHtml(s: string): string {
  return String(s ?? "")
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
  /** Rol bajo la firma, p. ej. «Fundador · Grow Business Platform». */
  founderRole?: string;
  /** «Verifica este certificado». */
  verifyLabel?: string;
  /** «ID del certificado». */
  verifyIdLabel?: string;
  /** Marca de agua de vista previa, p. ej. «VISTA PREVIA». */
  previewWatermark?: string;
  /** Nota bajo el QR de ejemplo: «Ejemplo — no verificable». */
  previewNote?: string;
};

export type CertificateVerification = {
  /** ID público emitido (GROW-IA-2026-XXXXXX) o de ejemplo. */
  publicId: string;
  /** URL pública de verificación que codifica el QR. */
  verifyUrl: string;
  /** SVG del QR ya generado (qrSvgPara). */
  qrSvg: string;
  /** True en vista previa admin: marca de agua + QR no verificable. */
  preview?: boolean;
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
  /** Bloque de verificación (QR + ID). Sin él no se dibuja QR. */
  verification?: CertificateVerification;
  /** Origen para resolver el logo RIV Goods (window.location.origin). */
  assetBase?: string;
};

const NAVY = "#0a1226";
const GOLD = "#c9a227";
const GOLD_LIGHT = "#e8c55c";
const CREAM = "#f8f5ee";

/** Logo NEST real (frontend/public/nest-logo.svg) en línea, blanco
 * sobre la banda azul marino. Se omite el texto japonés del SVG
 * original por legibilidad a tamaño de certificado. */
const NEST_LOGO_SVG = `<svg viewBox="180 -40 840 830" role="img" aria-label="NEST" style="height:44px;width:auto;display:block"><g fill="none" stroke="#ffffff" stroke-width="53" stroke-linejoin="miter"><path d="M318 228 L787 16 L771 522 L465 420 Z"/><path d="M318 228 L669 232 M787 16 L669 232 M465 420 L669 232 M771 522 L669 232"/></g><g fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="square"><path d="M220 759 V632 L390 759 V632"/><path d="M419 632 H589 V695 H470 M589 695 V759 H419"/><path d="M788 632 H618 V695 H788 V759 H618"/><path d="M817 632 H987 M902 632 V759"/></g></svg>`;

/** Sello circular dorado GROW · IA (año de emisión o de ejemplo). */
function selloSvg(year: string): string {
  return `<svg viewBox="0 0 160 160" role="img" aria-label="GROW IA ${escaparHtml(year)}" style="width:118px;height:118px;display:block"><circle cx="80" cy="80" r="76" fill="none" stroke="${GOLD}" stroke-width="2.5"/><circle cx="80" cy="80" r="64" fill="none" stroke="${GOLD_LIGHT}" stroke-width="1.2"/><path d="M80 30 l4 4 -4 4 -4 -4 Z" fill="${GOLD}"/><path d="M80 122 l4 4 -4 4 -4 -4 Z" fill="${GOLD}"/><text x="80" y="66" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="19" letter-spacing="3" fill="${GOLD}">GROW</text><text x="80" y="94" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="26" fill="${GOLD}">· IA ·</text><text x="80" y="116" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="16" letter-spacing="2" fill="${GOLD}">${escaparHtml(year)}</text></svg>`;
}

function anioDe(verification?: CertificateVerification): string {
  const m = verification?.publicId.match(/GROW-IA-(\d{4})-/);
  return m ? m[1] : String(new Date().getFullYear());
}

/** Genera el SVG del QR de verificación (librería `qrcode`, carga
 * diferida: solo entra al bundle cuando se genera un certificado). */
export async function qrSvgPara(url: string): Promise<string> {
  const QRCode = (await import("qrcode")).default;
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    width: 176,
    color: { dark: NAVY, light: "#ffffff" },
  });
}

/** HTML imprimible del certificado (se abre en ventana nueva y el
 * navegador ofrece imprimir/guardar como PDF). Sin recursos de
 * terceros: el único activo es el logo RIV Goods del propio origen. */
export function buildCertificateHtml(input: CertificateInput): string {
  const { lang, name, courseTitle, detailLine, items, dateLine, texts } = input;
  const verification = input.verification;
  const preview = verification?.preview === true;
  const assetBase = (input.assetBase ?? "").replace(/\/$/, "");
  const founderRole =
    texts.founderRole ??
    (lang === "en" ? "Founder · Grow Business Platform" : "Fundador · Grow Business Platform");
  const verifyLabel =
    texts.verifyLabel ??
    (lang === "en" ? "Verify this certificate" : "Verifica este certificado");
  const verifyIdLabel =
    texts.verifyIdLabel ?? (lang === "en" ? "Certificate ID" : "ID del certificado");
  const previewWatermark =
    texts.previewWatermark ?? (lang === "en" ? "PREVIEW" : "VISTA PREVIA");
  const previewNote =
    texts.previewNote ??
    (lang === "en" ? "Example — not verifiable" : "Ejemplo — no verificable");

  const itemsHtml =
    items && items.length > 0
      ? `<div class="modulos"><p class="modulos-titulo">${escaparHtml(texts.includesLabel)}</p><ul>${items
          .map((i) => `<li>${escaparHtml(i)}</li>`)
          .join("")}</ul></div>`
      : "";
  const detailHtml = detailLine ? `<p class="detalle">${escaparHtml(detailLine)}</p>` : "";

  const verifyHtml = verification
    ? `<div class="verifica">
        <div class="qr${preview ? " qr-ejemplo" : ""}">${verification.qrSvg}</div>
        <p class="verifica-titulo">${escaparHtml(verifyLabel)}</p>
        <p class="verifica-url">${escaparHtml(verification.verifyUrl.replace(/^https?:\/\//, ""))}</p>
        <p class="verifica-id">${escaparHtml(verifyIdLabel)}: <span>${escaparHtml(verification.publicId)}</span></p>
        ${preview ? `<p class="verifica-nota">${escaparHtml(previewNote)}</p>` : ""}
      </div>`
    : "";

  const watermarkHtml = preview
    ? `<div class="marca-agua" aria-hidden="true">${escaparHtml(previewWatermark)}</div>`
    : "";

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escaparHtml(texts.title)} — ${escaparHtml(courseTitle)}</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Georgia, 'Times New Roman', serif; margin: 0; padding: 20px; background: #e9e6dd; color: ${NAVY}; }
  .cert { position: relative; max-width: 1060px; margin: 0 auto; background: ${CREAM}; border: 3px solid ${GOLD}; box-shadow: inset 0 0 0 6px ${CREAM}, inset 0 0 0 8px ${GOLD_LIGHT}; overflow: hidden; }
  .banda { background: linear-gradient(180deg, #16294f 0%, ${NAVY} 78%); border-bottom: 3px solid ${GOLD}; padding: 18px 28px 16px; display: flex; align-items: center; gap: 16px; }
  .banda .lado { width: 150px; flex: none; display: flex; align-items: center; }
  .banda .lado.der { justify-content: flex-end; }
  .banda .centro { flex: 1; text-align: center; min-width: 0; }
  .marca { letter-spacing: 6px; text-transform: uppercase; color: ${GOLD_LIGHT}; font-size: 15px; margin: 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-weight: 600; }
  .curso-banda { color: #ffffff; font-size: 15px; font-style: italic; margin: 6px 0 0; }
  .riv-logo { width: 58px; height: 58px; border-radius: 50%; border: 2px solid ${GOLD_LIGHT}; display: block; }
  .cuerpo { padding: 26px 44px 8px; text-align: center; position: relative; }
  h1 { font-size: 40px; line-height: 1.1; margin: 0 0 4px; font-weight: 700; }
  .regla { display: flex; align-items: center; gap: 10px; max-width: 520px; margin: 12px auto 16px; }
  .regla::before, .regla::after { content: ""; flex: 1; border-top: 1px solid ${GOLD_LIGHT}; }
  .regla span { color: ${GOLD}; font-size: 11px; }
  .otorga { font-size: 16px; color: #33405c; margin: 0; }
  .nombre { font-size: 40px; font-weight: 700; margin: 10px 0 2px; overflow-wrap: anywhere; }
  .nombre-regla { width: min(520px, 80%); margin: 8px auto 14px; border-top: 2px solid ${GOLD}; }
  .completado { font-size: 15px; color: #33405c; margin: 0; }
  .curso { font-size: 22px; font-weight: 700; margin: 8px 0 4px; }
  .detalle { font-size: 15px; color: #33405c; margin: 4px auto 0; max-width: 760px; line-height: 1.45; }
  .modulos { margin: 16px auto 0; max-width: 760px; }
  .modulos-titulo { font-size: 14px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #33405c; margin: 0 0 8px; }
  .modulos ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 5px 26px; text-align: left; font-size: 13.5px; color: #1d2a47; }
  .modulos li { padding-left: 16px; position: relative; line-height: 1.35; }
  .modulos li::before { content: "◆"; position: absolute; left: 0; color: ${GOLD}; font-size: 9px; top: 3px; }
  .pie { display: flex; align-items: flex-end; justify-content: space-between; gap: 22px; padding: 20px 44px 6px; }
  .firma { flex: 1; min-width: 200px; text-align: left; }
  .firma-nombre { font-family: 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', 'Apple Chancery', cursive; font-size: 30px; color: ${NAVY}; margin: 0 0 2px; }
  .firma-linea { border-top: 1.5px solid ${NAVY}; padding-top: 6px; font-size: 13.5px; }
  .firma-rol { font-size: 12px; color: #5b6a87; margin-top: 2px; }
  .sello { flex: none; }
  .verifica { flex: 1; min-width: 190px; text-align: center; }
  .qr { width: 104px; height: 104px; margin: 0 auto; border: 1.5px solid ${GOLD}; padding: 5px; background: #ffffff; }
  .qr svg { width: 100%; height: 100%; display: block; }
  .qr-ejemplo { opacity: 0.55; }
  .verifica-titulo { font-size: 12.5px; font-weight: 700; margin: 8px 0 2px; }
  .verifica-url { font-size: 11px; color: #33405c; margin: 0; overflow-wrap: anywhere; font-family: 'Helvetica Neue', Arial, sans-serif; }
  .verifica-id { font-size: 11px; color: #33405c; margin: 3px 0 0; font-family: 'Helvetica Neue', Arial, sans-serif; }
  .verifica-id span { font-family: 'Courier New', monospace; font-weight: 700; color: ${NAVY}; }
  .verifica-nota { font-size: 11px; font-weight: 700; color: #9a3412; margin: 3px 0 0; }
  .fecha { text-align: center; font-size: 14px; color: #1d2a47; margin: 10px 44px 0; }
  .leyenda { margin: 12px 44px 22px; padding-top: 10px; border-top: 1px solid ${GOLD_LIGHT}; font-size: 11px; line-height: 1.5; color: #5b6a87; text-align: center; }
  .marca-agua { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 92px; font-weight: 800; letter-spacing: 8px; color: rgba(201,162,39,0.16); transform: rotate(-18deg); pointer-events: none; text-align: center; }
  @media (max-width: 640px) {
    body { padding: 10px; }
    .banda { padding: 14px 16px 12px; }
    .banda .lado { width: 84px; }
    .marca { font-size: 11px; letter-spacing: 3px; }
    .curso-banda { font-size: 12px; }
    .riv-logo { width: 44px; height: 44px; }
    .cuerpo { padding: 20px 20px 4px; }
    h1 { font-size: 29px; }
    .nombre { font-size: 30px; }
    .modulos ul { grid-template-columns: 1fr; }
    .pie { flex-wrap: wrap; padding: 16px 20px 4px; }
    .fecha, .leyenda { margin-left: 20px; margin-right: 20px; }
    .marca-agua { font-size: 54px; }
  }
  @media print {
    body { padding: 0; background: #ffffff; }
    .cert { max-width: none; width: 100%; box-shadow: inset 0 0 0 6px ${CREAM}, inset 0 0 0 8px ${GOLD_LIGHT}; }
  }
</style></head>
<body><div class="cert">
  <div class="banda">
    <div class="lado">${NEST_LOGO_SVG}</div>
    <div class="centro"><p class="marca">Grow Business Platform</p><p class="curso-banda">${escaparHtml(courseTitle)}</p></div>
    <div class="lado der"><img class="riv-logo" src="${escaparHtml(assetBase)}/riv-goods-logo.webp" alt="RIV Goods"></div>
  </div>
  <div class="cuerpo">
    <h1>${escaparHtml(texts.title)}</h1>
    <div class="regla"><span>◆</span></div>
    <p class="otorga">${escaparHtml(texts.grants)}</p>
    <p class="nombre">${escaparHtml(name)}</p>
    <div class="nombre-regla"></div>
    <p class="completado">${escaparHtml(texts.completed)}</p>
    <p class="curso">${escaparHtml(courseTitle)}</p>
    ${detailHtml}${itemsHtml}
  </div>
  <div class="pie">
    <div class="firma">
      <p class="firma-nombre">Rubén Navarrete</p>
      <div class="firma-linea">Rubén Navarrete</div>
      <p class="firma-rol">${escaparHtml(founderRole)}</p>
    </div>
    <div class="sello">${selloSvg(anioDe(verification))}</div>
    ${verifyHtml || '<div class="verifica"></div>'}
  </div>
  <p class="fecha">${escaparHtml(dateLine)}</p>
  <p class="leyenda">${escaparHtml(texts.legend)}</p>
  ${watermarkHtml}
</div>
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
