// Pack Empresa USA (2026-12-20): ruta guiada de 7 pasos para abrir
// una empresa en USA con herramientas gratuitas VERIFICADAS contra
// fuentes oficiales (análisis del reel de Bijal Thakor,
// ~/workspace/proactivity/pack-herramientas-empresa-usa-2026-12-20.md).
// Módulo PURO (sin React): lo consumen <EmpresaUsaPanel /> y el test
// lib/empresaUsa.test.ts.
//
// Reglas de honestidad del pack:
// - Ninguna herramienta externa se presenta como "absolutamente
//   gratis": cada una declara su límite gratis verificado y cuándo
//   conviene pagar. Fecha de verificación visible en la página.
// - Nada de promesas de crédito: la promesa del reel ($250k con
//   score 540 + trust) es falsa y riesgosa y NO se repite; el paso
//   de banco explica qué se exige de verdad.
// - El ahorro solo se muestra con matemática de precios oficiales
//   (tabla AHORRO_CA), nunca una cifra inflada.
// - Información general educativa, no asesoría legal ni fiscal:
//   cada paso enlaza la fuente oficial (IRS, Secretary of State,
//   D&B) y el descargo vive en la página y en el PDF.

/** Fecha en que se verificaron precios y límites contra fuentes
 * oficiales. Se muestra en la página y en el PDF. */
export const EMPRESA_USA_VERIFICADO = "2026-12-20";

/** Clave de localStorage del progreso de la checklist (patrón
 * roadmaps/recursos: gbp-*-v1). Guarda solo ids de pasos marcados
 * y el estado elegido en la calculadora; nada sale del navegador. */
export const EMPRESA_USA_KEY = "gbp-empresa-usa-v1";

export type PasoEmpresaId =
  | "nombre"
  | "llc"
  | "ein"
  | "duns"
  | "banco"
  | "web"
  | "venta";

export interface PasoEmpresaDef {
  id: PasoEmpresaId;
  /** Claves i18n bajo t.empresaUsa (paso<Nombre>Title/Desc/Accion). */
  titleKey: string;
  descKey: string;
  accionKey: string;
  /** Enlace oficial del trámite (null cuando el paso se resuelve
   * dentro de GROW o no hay un único sitio oficial). */
  oficialUrl: string | null;
  /** Herramienta GROW existente que cubre la necesidad (sin duplicar). */
  growHref: string | null;
  /** Costo real del paso en USD (null = depende del estado; la
   * calculadora lo resuelve). */
  costoUsd: number | null;
  /** Tiempo típico verificado (clave i18n). */
  tiempoKey: string;
}

export const PASOS_EMPRESA_USA: PasoEmpresaDef[] = [
  {
    id: "nombre",
    titleKey: "pasoNombreTitle",
    descKey: "pasoNombreDesc",
    accionKey: "pasoNombreAccion",
    oficialUrl: "https://www.uspto.gov/trademarks/search",
    growHref: "/crear",
    costoUsd: 0,
    tiempoKey: "pasoNombreTiempo",
  },
  {
    id: "llc",
    titleKey: "pasoLlcTitle",
    descKey: "pasoLlcDesc",
    accionKey: "pasoLlcAccion",
    oficialUrl: null,
    growHref: null,
    costoUsd: null,
    tiempoKey: "pasoLlcTiempo",
  },
  {
    id: "ein",
    titleKey: "pasoEinTitle",
    descKey: "pasoEinDesc",
    accionKey: "pasoEinAccion",
    oficialUrl: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online",
    growHref: null,
    costoUsd: 0,
    tiempoKey: "pasoEinTiempo",
  },
  {
    id: "duns",
    titleKey: "pasoDunsTitle",
    descKey: "pasoDunsDesc",
    accionKey: "pasoDunsAccion",
    oficialUrl: "https://www.dnb.com/duns-number/get-a-duns.html",
    growHref: null,
    costoUsd: 0,
    tiempoKey: "pasoDunsTiempo",
  },
  {
    id: "banco",
    titleKey: "pasoBancoTitle",
    descKey: "pasoBancoDesc",
    accionKey: "pasoBancoAccion",
    oficialUrl: "https://www.sba.gov/funding-programs/loans",
    growHref: "/facturas",
    costoUsd: 0,
    tiempoKey: "pasoBancoTiempo",
  },
  {
    id: "web",
    titleKey: "pasoWebTitle",
    descKey: "pasoWebDesc",
    accionKey: "pasoWebAccion",
    oficialUrl: null,
    growHref: "/herramientas/mapa-calor-publicitario",
    costoUsd: 0,
    tiempoKey: "pasoWebTiempo",
  },
  {
    id: "venta",
    titleKey: "pasoVentaTitle",
    descKey: "pasoVentaDesc",
    accionKey: "pasoVentaAccion",
    oficialUrl: null,
    growHref: "/tienda",
    costoUsd: 0,
    tiempoKey: "pasoVentaTiempo",
  },
];

export type HerramientaExternaId =
  | "irsEin"
  | "dnbDuns"
  | "zenbusiness"
  | "namelix"
  | "canva"
  | "mailerlite"
  | "rebrandly"
  | "typedream"
  | "zapier"
  | "calendly"
  | "grammarly"
  | "gumroad";

export interface HerramientaExternaDef {
  id: HerramientaExternaId;
  nombre: string;
  url: string;
  /** Claves i18n: ext<Id>Uso (para qué), ext<Id>Limite (límite gratis
   * verificado), ext<Id>Pago (cuándo pagar). */
  usoKey: string;
  limiteKey: string;
  pagoKey: string;
  /** Herramienta GROW que cubre lo mismo, si existe (sin duplicar). */
  growHref: string | null;
}

export const HERRAMIENTAS_EXTERNAS: HerramientaExternaDef[] = [
  { id: "irsEin", nombre: "IRS.gov — EIN", url: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online", usoKey: "extIrsEinUso", limiteKey: "extIrsEinLimite", pagoKey: "extIrsEinPago", growHref: null },
  { id: "dnbDuns", nombre: "Dun & Bradstreet — D-U-N-S", url: "https://www.dnb.com/duns-number/get-a-duns.html", usoKey: "extDnbDunsUso", limiteKey: "extDnbDunsLimite", pagoKey: "extDnbDunsPago", growHref: null },
  { id: "zenbusiness", nombre: "ZenBusiness Starter", url: "https://www.zenbusiness.com", usoKey: "extZenbusinessUso", limiteKey: "extZenbusinessLimite", pagoKey: "extZenbusinessPago", growHref: null },
  { id: "namelix", nombre: "Namelix", url: "https://namelix.com", usoKey: "extNamelixUso", limiteKey: "extNamelixLimite", pagoKey: "extNamelixPago", growHref: "/crear" },
  { id: "canva", nombre: "Canva Free", url: "https://www.canva.com", usoKey: "extCanvaUso", limiteKey: "extCanvaLimite", pagoKey: "extCanvaPago", growHref: "/crear" },
  { id: "mailerlite", nombre: "MailerLite Free", url: "https://www.mailerlite.com", usoKey: "extMailerliteUso", limiteKey: "extMailerliteLimite", pagoKey: "extMailerlitePago", growHref: "/correos" },
  { id: "rebrandly", nombre: "Rebrandly Free", url: "https://www.rebrandly.com", usoKey: "extRebrandlyUso", limiteKey: "extRebrandlyLimite", pagoKey: "extRebrandlyPago", growHref: "/herramientas/whatsapp" },
  { id: "typedream", nombre: "Typedream Free", url: "https://typedream.com", usoKey: "extTypedreamUso", limiteKey: "extTypedreamLimite", pagoKey: "extTypedreamPago", growHref: null },
  { id: "zapier", nombre: "Zapier Free", url: "https://zapier.com", usoKey: "extZapierUso", limiteKey: "extZapierLimite", pagoKey: "extZapierPago", growHref: null },
  { id: "calendly", nombre: "Calendly Free", url: "https://calendly.com", usoKey: "extCalendlyUso", limiteKey: "extCalendlyLimite", pagoKey: "extCalendlyPago", growHref: null },
  { id: "grammarly", nombre: "Grammarly Free", url: "https://www.grammarly.com", usoKey: "extGrammarlyUso", limiteKey: "extGrammarlyLimite", pagoKey: "extGrammarlyPago", growHref: "/crear#crear-copies" },
  { id: "gumroad", nombre: "Gumroad", url: "https://gumroad.com", usoKey: "extGumroadUso", limiteKey: "extGumroadLimite", pagoKey: "extGumroadPago", growHref: "/tienda" },
];

/** Matemática de ahorro año 1 en California con precios oficiales
 * verificados 2026-12-20: cada fila compara la ruta gratuita del
 * pack contra el add-on o plan pago equivalente. El total es la
 * suma de las filas, nunca una cifra suelta. */
export interface AhorroFila {
  id: string;
  /** Claves i18n: ahorro<Id>Concepto. */
  conceptoKey: string;
  /** Lo que cuesta con la ruta gratuita del pack (USD año 1). */
  packUsd: number;
  /** Lo que costaría el add-on/plan pago equivalente (USD año 1). */
  pagoUsd: number;
}

export const AHORRO_CA: AhorroFila[] = [
  // EIN directo en IRS.gov $0 vs add-on típico de EIN $99.
  { id: "ein", conceptoKey: "ahorroEinConcepto", packUsd: 0, pagoUsd: 99 },
  // LLC DIY: tarifa CA $70 + Statement of Information $20 = $90 vs
  // plan Pro $199 + la misma tarifa estatal $90 = $289.
  { id: "llc", conceptoKey: "ahorroLlcConcepto", packUsd: 90, pagoUsd: 289 },
  // Email: MailerLite Free $0 hasta 250 suscriptores vs Comfort
  // $12/mes = $144/año.
  { id: "email", conceptoKey: "ahorroEmailConcepto", packUsd: 0, pagoUsd: 144 },
  // Citas: Calendly Free $0 vs Standard $10/mes = $120/año.
  { id: "citas", conceptoKey: "ahorroCitasConcepto", packUsd: 0, pagoUsd: 120 },
  // Diseño: Canva Free $0 vs Pro $12/mes anual = $144/año.
  { id: "diseno", conceptoKey: "ahorroDisenoConcepto", packUsd: 0, pagoUsd: 144 },
];

export function ahorroTotal(filas: AhorroFila[] = AHORRO_CA): number {
  return filas.reduce((sum, f) => sum + (f.pagoUsd - f.packUsd), 0);
}

export function progresoChecklist(marcados: ReadonlySet<PasoEmpresaId>): {
  hechos: number;
  total: number;
  porcentaje: number;
} {
  const total = PASOS_EMPRESA_USA.length;
  const hechos = PASOS_EMPRESA_USA.filter((p) => marcados.has(p.id)).length;
  return {
    hechos,
    total,
    porcentaje: total === 0 ? 0 : Math.round((hechos / total) * 100),
  };
}

/** Siguiente paso sin marcar (para el CTA "sigue aquí"). */
export function siguientePaso(
  marcados: ReadonlySet<PasoEmpresaId>,
): PasoEmpresaDef | null {
  return PASOS_EMPRESA_USA.find((p) => !marcados.has(p.id)) ?? null;
}
