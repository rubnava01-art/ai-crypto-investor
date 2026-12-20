// Búsqueda de inventario (2026-12-17; fecha de alta 2026-12-20):
// además de nombre/SKU/descripción, encuentra por unidad (cruda y
// localizada), cantidades, precio unitario, valor total, stock bajo y
// fecha de alta (ISO y formateada, p. ej. "2026-12"). Es una función
// pura para probarla sin montar el panel y sin depender del idioma
// activo salvo en las etiquetas que el panel ya localiza.

export interface InventorySearchItem {
  name: string;
  sku: string | null;
  description: string | null;
  unit: string;
  quantity: number;
  min_stock: number;
  unit_price: number;
  total_value?: number;
  low_stock: boolean;
  created_at?: string | null;
}

export interface InventorySearchLabels {
  unitLabel: string;
  lowStock: string;
  onlyLowStock: string;
  perUnit: string;
  valueWord: string;
  minimum: string;
  formattedUnitPrice: string;
  formattedTotalValue: string;
  formattedCreatedAt?: string;
}

/** Minúsculas, sin acentos y con la coma decimal unificada a punto. */
export function normalizeInventorySearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\$/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function numericVariants(value: number): string[] {
  if (!Number.isFinite(value)) return [];
  const variants = new Set<string>([
    String(value),
    value.toFixed(2),
    value.toFixed(2).replace(".", ","),
  ]);
  if (Number.isInteger(value)) variants.add(String(value));
  return [...variants];
}

export function inventorySearchText(
  item: InventorySearchItem,
  labels: InventorySearchLabels,
): string {
  const lowStockTerms = item.low_stock
    ? [
        labels.lowStock,
        labels.onlyLowStock,
        "stock bajo",
        "low stock",
        "bajo",
        "low",
        "alerta",
        "alert",
      ]
    : [];
  return normalizeInventorySearch(
    [
      item.name,
      item.sku ?? "",
      item.description ?? "",
      item.unit,
      labels.unitLabel,
      ...numericVariants(item.quantity),
      ...numericVariants(item.min_stock),
      ...numericVariants(item.unit_price),
      ...numericVariants(item.total_value ?? item.quantity * item.unit_price),
      labels.formattedUnitPrice,
      labels.formattedTotalValue,
      labels.perUnit,
      labels.valueWord,
      labels.minimum,
      item.created_at ?? "",
      labels.formattedCreatedAt ?? "",
      ...lowStockTerms,
    ].join(" "),
  );
}

/**
 * Todos los términos escritos deben aparecer. Así, «caja 12.50» exige
 * unidad y precio a la vez, mientras que una búsqueda vacía muestra todo.
 */
export function matchesInventorySearch(
  item: InventorySearchItem,
  query: string,
  labels: InventorySearchLabels,
): boolean {
  const normalizedQuery = normalizeInventorySearch(query);
  if (!normalizedQuery) return true;
  const haystack = inventorySearchText(item, labels);
  return normalizedQuery.split(" ").every((term) => haystack.includes(term));
}
