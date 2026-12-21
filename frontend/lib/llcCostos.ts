// Costos oficiales de LLC por estado (Pack Empresa USA, 2026-12-20).
// Módulo PURO: lo consumen <EmpresaUsaPanel /> y el test
// lib/llcCostos.test.ts. Datos verificados contra la fuente oficial
// de cada estado (Secretary of State / .gov) en la fecha indicada;
// el detalle y las fuentes viven en el JSON de verificación del
// lote (~/workspace/pack-empresa-2026-12-20/llc-costos-verificados.json).
//
// Reglas:
// - `null` = sin verificar contra fuente oficial: la calculadora lo
//   muestra como «sin verificar» y NO lo suma como $0 (sumarlo como
//   cero inventaría un costo). El total se marca parcial.
// - El reporte bienal se anualiza (monto/2) solo para el total de
//   «cada año siguiente»; el año 1 usa la nota de primer año cuando
//   el estado cobra el primer reporte al formar o a los 90 días.
// - El agente registrado comercial es opcional y usa el precio de
//   referencia verificado ($199/año, ZenBusiness); quien tiene
//   dirección física en el estado puede ser su propio agente.

export const LLC_VERIFICADO = "2026-12-20";
export const AGENTE_REGISTRADO_USD = 199;

export interface EstadoLlcDef {
  codigo: string;
  nombre: string;
  /** Tarifa de Articles of Organization (USD). null = sin verificar. */
  formacionUsd: number | null;
  reporteNombre: string;
  /** Monto del reporte por periodo (USD). null = sin verificar. */
  reporteUsd: number | null;
  /** "anual" | "bienal" | "ninguno" (sin reporte periódico). */
  reporteFrecuencia: "anual" | "bienal" | "ninguno";
  /** Impuesto anual mínimo especial (USD); 0 = no aplica. */
  impuestoAnualMinimoUsd: number | null;
  impuestoNombre: string;
  /** Si el primer reporte se paga el año 1 (formación o 90 días). */
  reportePrimerAnio: boolean;
  fuenteFormacion: string;
  fuenteReporte: string;
  /** Nota de primer año (clave i18n no: texto factual corto en es;
   * la UI lo muestra tal cual con la etiqueta de primer año). */
  notaPrimerAnio: string;
}

export const ESTADOS_LLC: EstadoLlcDef[] = [
  { codigo: "AL", nombre: "Alabama", formacionUsd: 200, reporteNombre: "Sin reporte anual ante SOS", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "Business Privilege Tax (exento si el impuesto calculado es ≤$100)", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.alabama.gov/business-entities/llcs", fuenteReporte: "https://www.sos.alabama.gov/business-entities/llcs", notaPrimerAnio: "desde 1 ene 2024" },
  { codigo: "AK", nombre: "Alaska", formacionUsd: 250, reporteNombre: "Biennial Report", reporteUsd: 100, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.commerce.alaska.gov/web/cbpl/Corporations/CorporationFormsFees", fuenteReporte: "https://www.commerce.alaska.gov/web/cbpl/Corporations/CorporationFormsFees", notaPrimerAnio: "2 ene del año de paridad de formación; Initial Report $0 dentro de 6 meses" },
  { codigo: "AZ", nombre: "Arizona", formacionUsd: 50, reporteNombre: "Sin reporte anual", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://azcc.gov/docs/default-source/corps-files/fee-schedules/fee-schedule-llcs.pdf", fuenteReporte: "https://azcc.gov/docs/default-source/corps-files/fee-schedules/fee-schedule-llcs.pdf", notaPrimerAnio: "" },
  { codigo: "AR", nombre: "Arkansas", formacionUsd: 45, reporteNombre: "Annual LLC Franchise Tax Report", reporteUsd: 150, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Incluido en el reporte (franchise tax $150)", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.arkansas.gov/business-commercial-services-bcs/forms-fees/llc", fuenteReporte: "https://www.sos.arkansas.gov/business-commercial-services-bcs/franchise-tax-report-forms", notaPrimerAnio: "vence 1 may; el primero el 1 may del año siguiente a la formación" },
  { codigo: "CA", nombre: "California", formacionUsd: 70, reporteNombre: "Statement of Information (LLC-12)", reporteUsd: 20, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 800, impuestoNombre: "Annual LLC tax FTB (franchise tax)", reportePrimerAnio: true, fuenteFormacion: "https://www.sos.ca.gov/business-programs/business-entities/forms/limited-liability-companies-california-domestic", fuenteReporte: "https://www.sos.ca.gov/business-programs/business-entities/forms/limited-liability-companies-california-domestic", notaPrimerAnio: "el primero dentro de 90 días de la formación" },
  { codigo: "CO", nombre: "Colorado", formacionUsd: 50, reporteNombre: "Periodic Report", reporteUsd: 25, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://taxhackers.io/us-llc/colorado-llc-cost", fuenteReporte: "https://www.sos.state.co.us/pubs/newsRoom/pressReleases/2024/PR20240617Fees.html", notaPrimerAnio: "ventana: 2 meses antes a 2 meses después del mes aniversario; el primero cerca del primer aniversario" },
  { codigo: "CT", nombre: "Connecticut", formacionUsd: 120, reporteNombre: "Annual Report", reporteUsd: 80, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (Business Entity Tax derogado tras 31 dic 2018)", reportePrimerAnio: false, fuenteFormacion: "https://business.ct.gov/knowledge-base/articles/domestic-limited-liability-companies-forms-and-fees", fuenteReporte: "https://business.ct.gov/knowledge-base/articles/domestic-limited-liability-companies-forms-and-fees", notaPrimerAnio: "1 ene–31 mar; el primero el año siguiente a la formación" },
  { codigo: "DE", nombre: "Delaware", formacionUsd: 110, reporteNombre: "Sin reporte anual", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 400, impuestoNombre: "Annual tax (franchise tax LLC)", reportePrimerAnio: false, fuenteFormacion: "https://corp.delaware.gov/LLC_Forms/LLC%20Formation.pdf", fuenteReporte: "https://corp.delaware.gov/alt-entitytaxinstructions/", notaPrimerAnio: "" },
  { codigo: "DC", nombre: "District of Columbia", formacionUsd: 99, reporteNombre: "Biennial Report (BRA-25)", reporteUsd: 300, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 250, impuestoNombre: "Unincorporated Business Franchise Tax (mínimo si ingreso bruto DC > $12,000)", reportePrimerAnio: false, fuenteFormacion: "https://dlcp.dc.gov/page/corporations-division-fees-limited-liability-company", fuenteReporte: "https://dlcp.dc.gov/service/domestic-limited-liability-company", notaPrimerAnio: "1 abr del año siguiente a la formación y cada 2 años" },
  { codigo: "FL", nombre: "Florida", formacionUsd: 125, reporteNombre: "Annual Report", reporteUsd: 138.75, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://dos.fl.gov/sunbiz/forms/fees/llc-fees", fuenteReporte: "https://dos.fl.gov/sunbiz/forms/fees/llc-fees", notaPrimerAnio: "1 ene–1 may; el primero el año calendario siguiente a la formación" },
  { codigo: "GA", nombre: "Georgia", formacionUsd: 110, reporteNombre: "Annual Registration", reporteUsd: 60, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://sos.ga.gov/sites/default/files/forms/Reference%20-%20Filing%20Fees.pdf", fuenteReporte: "https://sos.ga.gov/sites/default/files/forms/Reference%20-%20Filing%20Fees.pdf", notaPrimerAnio: "1 ene–1 abr; el primero el año siguiente a la formación" },
  { codigo: "HI", nombre: "Hawaii", formacionUsd: 51, reporteNombre: "Annual Report", reporteUsd: 12.5, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (GET es impuesto a transacciones, no mínimo de entidad)", reportePrimerAnio: false, fuenteFormacion: "https://cca.hawaii.gov/breg/registration/dllc/", fuenteReporte: "https://cca.hawaii.gov/blog/third-quarter-hawaii-annual-business-reports-due/", notaPrimerAnio: "fin del trimestre calendario de formación: 31 mar/30 jun/30 sep/31 dic; no vence el año de formación" },
  { codigo: "ID", nombre: "Idaho", formacionUsd: 100, reporteNombre: "Annual Report", reporteUsd: 0, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://archive.sos.idaho.gov/CORP/forms/LLC/LLC%20Cert%20Org.pdf", fuenteReporte: "https://sos.idaho.gov/business-resources/business-faq/", notaPrimerAnio: "último día del mes aniversario; el primero el año siguiente a la formación" },
  { codigo: "IL", nombre: "Illinois", formacionUsd: 150, reporteNombre: "Annual Report (LLC 50.1)", reporteUsd: 75, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.ilsos.gov/publications/business-services/llc.html", fuenteReporte: "https://www.ilsos.gov/publications/pdf_publications/llc501.pdf", notaPrimerAnio: "antes del primer día del mes aniversario; el primero el año siguiente a la formación" },
  { codigo: "IN", nombre: "Indiana", formacionUsd: 95, reporteNombre: "Business Entity Report", reporteUsd: 31, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://forms.in.gov/Download.aspx?id=16988", fuenteReporte: "https://www.in.gov/sos/business/business-entity-reports", notaPrimerAnio: "mes aniversario cada 2 años; el primero 2 años tras la formación" },
  { codigo: "IA", nombre: "Iowa", formacionUsd: 50, reporteNombre: "Biennial Report", reporteUsd: 30, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://sos.iowa.gov/businesses/business-entity-forms-and-fees?ref=nickfogle.com", fuenteReporte: "https://sos.iowa.gov/businesses/business-entity-forms-and-fees?ref=nickfogle.com", notaPrimerAnio: "1 ene–1 abr de años impares; el primero el primer año impar tras la formación" },
  { codigo: "KS", nombre: "Kansas", formacionUsd: 85, reporteNombre: "Biennial Information Report (ILC)", reporteUsd: 90, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (franchise tax derogado en 2011)", reportePrimerAnio: false, fuenteFormacion: "https://Sos.Ks.gov/forms/business_services/DL.pdf", fuenteReporte: "https://Sos.Ks.gov/forms/business_services/ILC.pdf", notaPrimerAnio: "15 abr del año de paridad; formada en 2026, el primero en 2028" },
  { codigo: "KY", nombre: "Kentucky", formacionUsd: 40, reporteNombre: "Annual Report", reporteUsd: 15, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 175, impuestoNombre: "Limited Liability Entity Tax (LLET) mínimo", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.ky.gov/bus/business-filings/Pages/Fees.aspx", fuenteReporte: "https://www.sos.ky.gov/bus/business-filings/Pages/Annual-Reports.aspx", notaPrimerAnio: "1 ene–30 jun; el primero el año siguiente a la formación" },
  { codigo: "LA", nombre: "Louisiana", formacionUsd: 125, reporteNombre: "Annual Report", reporteUsd: 35, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.la.gov/media/az4hakzc/365-articles-of-organization-louisiana-limited-liability-company.pdf", fuenteReporte: "https://www.legis.la.gov/Legis/ViewDocument.aspx?d=1476525", notaPrimerAnio: "en o antes del aniversario; el primero al primer aniversario" },
  { codigo: "ME", nombre: "Maine", formacionUsd: 175, reporteNombre: "Annual Report", reporteUsd: 85, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.maine.gov/sos/corporations-commissions/i-need-a-business-form/limited-liability-company-forms", fuenteReporte: "https://www.maine.gov/sos/corporations-commissions/i-need-a-business-form/limited-liability-company-forms", notaPrimerAnio: "1 ene–1 jun; entidades en registro al 31 dic, el primero el año siguiente a la formación" },
  { codigo: "MD", nombre: "Maryland", formacionUsd: 100, reporteNombre: "Annual Report (Form 1)", reporteUsd: 300, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (el cargo anual es el reporte de $300)", reportePrimerAnio: true, fuenteFormacion: "https://sdat.prod.maryland.gov/media/155", fuenteReporte: "https://dat.maryland.gov/Documents/Accessible%20Documents/BPP%20-%20Annual%20Reports%20and%20Returns/2025%20Filings%20-%20Form%201%20Business%20Entity%20Annual%20Report_0426-A.pdf", notaPrimerAnio: "15 abr; entidades existentes al 1 ene, el primero el 15 abr tras la formación" },
  { codigo: "MA", nombre: "Massachusetts", formacionUsd: 500, reporteNombre: "Annual Report", reporteUsd: 500, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sec.state.ma.us/divisions/corporations/general-information/corporations-filing-fees.htm", fuenteReporte: "https://www.sec.state.ma.us/divisions/corporations/general-information/corporations-filing-fees.htm", notaPrimerAnio: "en o antes del aniversario de la presentación original" },
  { codigo: "MI", nombre: "Michigan", formacionUsd: 50, reporteNombre: "Annual Statement", reporteUsd: 25, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.michigan.gov/-/media/Project/Websites/lara/cscl/Folder6/Filing_Fees.pdf?rev=c74f2002f79e442a8095eaa6a5d3d5f4", fuenteReporte: "https://www.michigan.gov/lara/bureau-list/cscl/corps/frequently-asked-questions", notaPrimerAnio: "15 feb; el primero el año siguiente a la formación; formada después del 30 sep salta el 15 feb inmediato" },
  { codigo: "MN", nombre: "Minnesota", formacionUsd: 155, reporteNombre: "Annual Renewal", reporteUsd: 0, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.mn.gov/business-liens/start-a-business/business-filing-certification-fee-schedule", fuenteReporte: "https://www.sos.mn.gov/business-liens/start-a-business/business-filing-certification-fee-schedule", notaPrimerAnio: "31 dic; el primero el año calendario siguiente a la formación" },
  { codigo: "MS", nombre: "Mississippi", formacionUsd: 50, reporteNombre: "Annual Report", reporteUsd: 0, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.ms.gov/content/documents/Business/Services%20&%20Fees%20Document.pdf", fuenteReporte: "https://www.sos.ms.gov/content/documents/Business/Services%20&%20Fees%20Document.pdf", notaPrimerAnio: "1 ene–15 abr; el primero el año siguiente a la formación" },
  { codigo: "MO", nombre: "Missouri", formacionUsd: 50, reporteNombre: "Sin reporte anual", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.mo.gov/CMSImages/Business/fees.pdf", fuenteReporte: "https://www.sos.mo.gov/business/faqs", notaPrimerAnio: "" },
  { codigo: "MT", nombre: "Montana", formacionUsd: 35, reporteNombre: "Annual Report", reporteUsd: 0, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://sosmt.gov/business/fees/", fuenteReporte: "https://sosmt.gov/business/fees/", notaPrimerAnio: "1 ene–15 abr; el primero el año siguiente a la formación" },
  { codigo: "NE", nombre: "Nebraska", formacionUsd: 100, reporteNombre: "Biennial Report", reporteUsd: 25, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://sos.nebraska.gov/sites/default/files/doc/business-services/Corporations/Forms/CertificateOfOrganization.pdf", fuenteReporte: "https://sos.nebraska.gov/business-services/forms-and-fee-information?ref=nickfogle.com", notaPrimerAnio: "1 ene–1 abr de años impares; el primero el primer año impar tras la formación" },
  { codigo: "NV", nombre: "Nevada", formacionUsd: 75, reporteNombre: "Annual List of Managers/Members + State Business License", reporteUsd: 350, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (la licencia comercial estatal va en el reporte)", reportePrimerAnio: true, fuenteFormacion: "https://www.nvsos.gov/sos/home/showpublisheddocument?id=6552", fuenteReporte: "https://www.nvsos.gov/businesses/commercial-recordings/forms-fees", notaPrimerAnio: "último día del mes aniversario; la Initial List y la licencia se pagan al formar" },
  { codigo: "NH", nombre: "New Hampshire", formacionUsd: 100, reporteNombre: "Annual Report", reporteUsd: 100, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.nh.gov/corporations-0/forms-and-fees/limited-liability-companies", fuenteReporte: "https://www.sos.nh.gov/corporations-0/forms-and-fees/limited-liability-companies", notaPrimerAnio: "1 ene–1 abr; el primero el año siguiente a la formación" },
  { codigo: "NJ", nombre: "New Jersey", formacionUsd: 100, reporteNombre: "Annual Report", reporteUsd: 75, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno para LLC de un solo miembro", reportePrimerAnio: false, fuenteFormacion: "https://llcforming.com/new-jersey-llc-cost", fuenteReporte: "https://llcforming.com/new-jersey-llc-cost", notaPrimerAnio: "último día del mes aniversario; el primero al primer aniversario" },
  { codigo: "NM", nombre: "New Mexico", formacionUsd: 50, reporteNombre: "Sin reporte anual", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.nm.gov/business-services/statutes-governing-business-in-nm/", fuenteReporte: "https://www.sos.nm.gov/business-services/statutes-governing-business-in-nm/", notaPrimerAnio: "" },
  { codigo: "NY", nombre: "New York", formacionUsd: 200, reporteNombre: "Biennial Statement", reporteUsd: 9, reporteFrecuencia: "bienal", impuestoAnualMinimoUsd: 25, impuestoNombre: "LLC filing fee (IT-204-LL) mínimo", reportePrimerAnio: false, fuenteFormacion: "https://dos.ny.gov/fee-schedules", fuenteReporte: "https://dos.ny.gov/fee-schedules", notaPrimerAnio: "mes calendario de formación cada 2 años; el primero 2 años tras la formación" },
  { codigo: "NC", nombre: "North Carolina", formacionUsd: 125, reporteNombre: "Annual Report", reporteUsd: 200, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sosnc.gov/fees", fuenteReporte: "https://sosnc.gov/divisions/business_registration/annual_report_due_dates", notaPrimerAnio: "15 abr; el primero el año siguiente a la creación" },
  { codigo: "ND", nombre: "North Dakota", formacionUsd: 135, reporteNombre: "Annual Report", reporteUsd: 50, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.nd.gov/business/business-services/business-structures/limited-liability-company-llc?ref=nickfogle.com", fuenteReporte: "https://www.sos.nd.gov/business/business-services/business-structures/limited-liability-company-llc?ref=nickfogle.com", notaPrimerAnio: "15 nov; el primero el año siguiente a la formación" },
  { codigo: "OH", nombre: "Ohio", formacionUsd: 99, reporteNombre: "Sin reporte anual ni bienal", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno (CAT solo sobre $6M de ingresos brutos Ohio)", reportePrimerAnio: false, fuenteFormacion: "https://www.ohiosos.gov/assets/610.pdf", fuenteReporte: "https://www.ohiosos.gov/business/business-filing-forms", notaPrimerAnio: "" },
  { codigo: "OK", nombre: "Oklahoma", formacionUsd: 100, reporteNombre: "Annual Certificate", reporteUsd: 25, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://oklahoma.gov/content/dam/ok/en/sos/documents/businesses/forms/Fm0074.pdf", fuenteReporte: "https://oklahoma.gov/content/dam/ok/en/sos/documents/businesses/forms/Fm0074.pdf", notaPrimerAnio: "aniversario de la presentación; el primero al primer aniversario" },
  { codigo: "OR", nombre: "Oregon", formacionUsd: 100, reporteNombre: "Annual Report (Renewal)", reporteUsd: 100, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno para LLC de un solo miembro (disregarded)", reportePrimerAnio: false, fuenteFormacion: "https://sos.oregon.gov/business/Documents/business-registry-forms/br-fee-schedule.pdf", fuenteReporte: "https://sos.oregon.gov/business/Documents/business-registry-forms/br-fee-schedule.pdf", notaPrimerAnio: "aniversario de la presentación original; el primero al primer aniversario" },
  { codigo: "PA", nombre: "Pennsylvania", formacionUsd: 125, reporteNombre: "Annual Report", reporteUsd: 7, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://llcforming.com/pennsylvania-llc", fuenteReporte: "https://www.pa.gov/agencies/dos/alerts-and-notices/business-and-charities-scams", notaPrimerAnio: "1 ene–30 sep; el primero el año calendario siguiente a la formación" },
  { codigo: "RI", nombre: "Rhode Island", formacionUsd: 150, reporteNombre: "Annual Report (Form 632)", reporteUsd: 50, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 400, impuestoNombre: "Minimum corporate tax / annual charge (§7-16-67)", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.ri.gov/divisions/business-services/business-basics/costs-and-fees", fuenteReporte: "https://www.sos.ri.gov/divisions/business-services/ri-business/file-your-annual-report", notaPrimerAnio: "1 feb–1 may; el primero el año siguiente a la formación" },
  { codigo: "SC", nombre: "South Carolina", formacionUsd: 110, reporteNombre: "Sin reporte anual", reporteUsd: 0, reporteFrecuencia: "ninguno", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://llcforming.com/south-carolina-llc", fuenteReporte: "https://llcforming.com/south-carolina-llc", notaPrimerAnio: "" },
  { codigo: "SD", nombre: "South Dakota", formacionUsd: 150, reporteNombre: "Annual Report", reporteUsd: 55, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.sdsos.gov/general-information/filing-fees.aspx", fuenteReporte: "https://www.sdsos.gov/general-information/filing-fees.aspx", notaPrimerAnio: "día 1 del mes aniversario; el primero un año después del mes aniversario" },
  { codigo: "TN", nombre: "Tennessee", formacionUsd: 300, reporteNombre: "Annual Report", reporteUsd: 300, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 100, impuestoNombre: "Franchise tax mínimo (más Excise 6.5% sobre ingreso TN)", reportePrimerAnio: false, fuenteFormacion: "https://sos.tn.gov/businesses/services/business-forms-fees", fuenteReporte: "https://sos.tn.gov/businesses/services/business-forms-fees", notaPrimerAnio: "1 abr tras el cierre fiscal; el primero el 1 abr tras el año de formación" },
  { codigo: "TX", nombre: "Texas", formacionUsd: 300, reporteNombre: "Public Information Report (Comptroller)", reporteUsd: 0, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Franchise tax ($0 si ingresos totales ≤ $2,650,000 en 2026–2027)", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.state.tx.us/corp/instructions/205.shtml", fuenteReporte: "https://comptroller.texas.gov/taxes/franchise", notaPrimerAnio: "15 may; el primero el 15 may del año siguiente a la formación" },
  { codigo: "UT", nombre: "Utah", formacionUsd: 59, reporteNombre: "Annual Renewal", reporteUsd: 18, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://commerce.utah.gov/wp-content/uploads/2023/04/currentfees.pdf", fuenteReporte: "https://commerce.utah.gov/wp-content/uploads/2023/04/currentfees.pdf", notaPrimerAnio: "último día del mes aniversario; el primero en el mes de formación del año siguiente" },
  { codigo: "VT", nombre: "Vermont", formacionUsd: 155, reporteNombre: "Annual Report", reporteUsd: 45, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno para LLC de un solo miembro (disregarded)", reportePrimerAnio: false, fuenteFormacion: "https://sos.vermont.gov/business-services/fees-statutes", fuenteReporte: "https://sos.vermont.gov/business-services/business-filings/annualbiennial-reports", notaPrimerAnio: "dentro de 3 meses tras el cierre del año fiscal; solo en línea" },
  { codigo: "VA", nombre: "Virginia", formacionUsd: 100, reporteNombre: "Annual Registration Fee", reporteUsd: 50, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://www.scc.virginia.gov/businesses/forms-and-fees/virginia-limited-liability-companies", fuenteReporte: "https://www.scc.virginia.gov/businesses/business-faqs/annual-registration-fees", notaPrimerAnio: "último día del mes aniversario; sin cargo el año de formación" },
  { codigo: "WA", nombre: "Washington", formacionUsd: 180, reporteNombre: "Annual Report", reporteUsd: 70, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Ninguno fijo (B&O tax sobre ingresos brutos con crédito small business)", reportePrimerAnio: false, fuenteFormacion: "https://www.sos.wa.gov/sites/default/files/2025-06/6.2025%20-%20LLC%20-%20COF_0.pdf", fuenteReporte: "https://www.sos.wa.gov/corps/forms.aspx", notaPrimerAnio: "último día del mes de formación; el primero un año tras la formación" },
  { codigo: "WV", nombre: "West Virginia", formacionUsd: 100, reporteNombre: "Annual Report", reporteUsd: 25, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://sos.wv.gov/media/282/download?inline=", fuenteReporte: "https://sos.wv.gov/media/229/download?inline", notaPrimerAnio: "1 ene–30 jun; el primero el año siguiente a la formación" },
  { codigo: "WI", nombre: "Wisconsin", formacionUsd: 130, reporteNombre: "Annual Report (Form 5)", reporteUsd: 25, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "", reportePrimerAnio: false, fuenteFormacion: "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/Fees.aspx", fuenteReporte: "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/Fees.aspx", notaPrimerAnio: "último día del trimestre calendario aniversario: 31 mar/30 jun/30 sep/31 dic; el primero el año siguiente a la formación" },
  { codigo: "WY", nombre: "Wyoming", formacionUsd: 100, reporteNombre: "Annual Report License Tax", reporteUsd: 60, reporteFrecuencia: "anual", impuestoAnualMinimoUsd: 0, impuestoNombre: "Incluido en el reporte (license tax)", reportePrimerAnio: false, fuenteFormacion: "https://sos.wyo.gov/Business/docs/BusinessFees.pdf", fuenteReporte: "https://sos.wyo.gov/Business/docs/BusinessFees.pdf", notaPrimerAnio: "día 1 del mes aniversario; el primero un año tras la formación" },
];

export interface CostoLlcResultado {
  estado: EstadoLlcDef;
  formacionUsd: number | null;
  reporteAnio1Usd: number | null;
  impuestoUsd: number | null;
  agenteUsd: number;
  /** Suma año 1 de lo verificado; null si falta la formación. */
  totalAnio1: number | null;
  /** Suma recurrente anual (reporte anualizado + impuesto + agente). */
  totalAnioSiguiente: number | null;
  /** true si algún componente quedó sin verificar. */
  parcial: boolean;
}

export function costoLlc(
  estado: EstadoLlcDef,
  conAgente: boolean,
): CostoLlcResultado {
  const agenteUsd = conAgente ? AGENTE_REGISTRADO_USD : 0;
  const reporteAnio1Usd =
    estado.reporteUsd === null
      ? null
      : estado.reportePrimerAnio
        ? estado.reporteUsd
        : 0;
  const reporteAnualizado =
    estado.reporteUsd === null
      ? null
      : estado.reporteFrecuencia === "bienal"
        ? estado.reporteUsd / 2
        : estado.reporteFrecuencia === "ninguno"
          ? 0
          : estado.reporteUsd;
  const parcial =
    estado.formacionUsd === null ||
    estado.reporteUsd === null ||
    estado.impuestoAnualMinimoUsd === null;
  const totalAnio1 =
    estado.formacionUsd === null
      ? null
      : estado.formacionUsd +
        (reporteAnio1Usd ?? 0) +
        (estado.impuestoAnualMinimoUsd ?? 0) +
        agenteUsd;
  const totalAnioSiguiente =
    reporteAnualizado === null && estado.impuestoAnualMinimoUsd === null
      ? null
      : (reporteAnualizado ?? 0) +
        (estado.impuestoAnualMinimoUsd ?? 0) +
        agenteUsd;
  return {
    estado,
    formacionUsd: estado.formacionUsd,
    reporteAnio1Usd,
    impuestoUsd: estado.impuestoAnualMinimoUsd,
    agenteUsd,
    totalAnio1,
    totalAnioSiguiente,
    parcial,
  };
}

export function estadoLlc(codigo: string): EstadoLlcDef | undefined {
  return ESTADOS_LLC.find((e) => e.codigo === codigo);
}

export function coberturaLlc(): { verificados: number; total: number } {
  const verificados = ESTADOS_LLC.filter(
    (e) => e.formacionUsd !== null && e.reporteUsd !== null,
  ).length;
  return { verificados, total: ESTADOS_LLC.length };
}
