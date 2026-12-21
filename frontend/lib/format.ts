// Formato de dinero y fechas, centralizado (Fase 4, FE6).
// Antes cada panel tenía su propio formateador (dashboard, InvestorPanel,
// FacturasPanel, InventarioPanel) con la misma lógica y derivas visibles
// (Inventario en MXN, Facturas en USD). El dinero sigue siendo string en el
// API; aquí solo se formatea para mostrar, nunca se redondea para guardar.

/** Dinero para mostrar. null/"" → "—" (mismo marcador que ya usaba el dashboard). */
export function formatMoney(
  value: string | number | null | undefined,
  currency: string = "USD",
  locale: string = "en-US",
): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(locale, { style: "currency", currency, maximumFractionDigits: 2 });
}

/** Precio USD único de la plataforma (pulido 2026-12-21, auditoría
 * S-3): "$49.99" en Tienda, Portafolio y calculadoras; la moneda se
 * nombra aparte como sufijo pequeño donde hace falta. */
export function formatPriceUsd(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "—";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Precio gratis: "0.00", 0 o "0" (la guía de /estudiar es gratuita).
 * null/"" o un valor no numérico no cuentan como gratis: un precio
 * ausente debe seguir mostrando "—" o su importe, nunca "Gratis". */
export function isFreePrice(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined || value === "") return false;
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) && n === 0;
}

/** Fecha sola (día + mes corto + año) en hora local, o null si no hay fecha. */
export function formatDate(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
}

/** Fecha y hora locales (día + mes corto + hora:minuto), o "" si no hay fecha. */
export function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Fecha y hora en UTC con sufijo " UTC" (formato que ya usaba el dashboard). */
export function formatDateTimeUtc(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", { timeZone: "UTC", hour12: false }) + " UTC";
}

/** Escapa texto para interpolarlo en HTML (C1, 2026-11-13): & < > " '.
 * Sin esto, un dato guardado (p. ej. la descripción de una factura, que
 * puede venir del CRM) podía romper el HTML de impresión e inyectar
 * script en una ventana del mismo origen (XSS almacenado). */
export function escapeHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
