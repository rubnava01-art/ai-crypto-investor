// Buscador de catálogo (#146): palabras sueltas (AND), sin acentos y
// con sinónimos ES/EN frecuentes, para que «shirt margen» o
// «reviews google» encuentren la ruta sin escribir la frase exacta.
const SYNONYMS: string[][] = [
  ["camiseta", "camisetas", "shirt", "shirts", "tshirt", "playera", "playeras"],
  ["resena", "resenas", "review", "reviews", "google"],
  ["llamada", "llamadas", "call", "calls", "telefono", "phone"],
  ["precio", "precios", "price", "pricing", "margen", "margin"],
  ["gratis", "free", "gratuito", "gratuita"],
  ["empresa", "business", "llc", "negocio"],
  ["grant", "grants", "fondo", "fondos", "ayuda", "ayudas"],
  ["deuda", "deudas", "debt", "debts"],
  ["cliente", "clientes", "customer", "customers", "crm"],
  ["factura", "facturas", "invoice", "invoices"],
  ["inventario", "inventory", "stock"],
  ["mensaje", "mensajes", "message", "messages", "whatsapp"],
  ["venta", "ventas", "sale", "sales", "vender", "sell"],
  ["tienda", "store", "shop", "dropshipping"],
];

export function normalizeCatalogText(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function alternatives(token: string): string[] {
  const group = SYNONYMS.find((g) => g.includes(token));
  return group ?? [token];
}

export function matchesCatalogQuery(haystack: string, query: string): boolean {
  const text = normalizeCatalogText(haystack);
  const tokens = normalizeCatalogText(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((token) => alternatives(token).some((alt) => text.includes(alt)));
}
