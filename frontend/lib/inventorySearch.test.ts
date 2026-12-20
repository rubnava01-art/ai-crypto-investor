import assert from "node:assert/strict";
import test from "node:test";
import {
  matchesInventorySearch,
  normalizeInventorySearch,
  type InventorySearchItem,
  type InventorySearchLabels,
} from "./inventorySearch";

const labelsEs: InventorySearchLabels = {
  unitLabel: "caja",
  lowStock: "Stock bajo",
  onlyLowStock: "Solo stock bajo",
  perUnit: "c/u",
  valueWord: "valor",
  minimum: "mínimo",
  formattedUnitPrice: "$12.50",
  formattedTotalValue: "$37.50",
};

const labelsEn: InventorySearchLabels = {
  unitLabel: "box",
  lowStock: "Low stock",
  onlyLowStock: "Low stock only",
  perUnit: "each",
  valueWord: "value",
  minimum: "minimum",
  formattedUnitPrice: "$12.50",
  formattedTotalValue: "$37.50",
};

const lowItem: InventorySearchItem = {
  name: "Camiseta básica",
  sku: "CAM-001",
  description: "Algodón",
  unit: "caja",
  quantity: 3,
  min_stock: 5,
  unit_price: 12.5,
  total_value: 37.5,
  low_stock: true,
};

const healthyItem: InventorySearchItem = {
  ...lowItem,
  name: "Gorra",
  sku: "GOR-001",
  quantity: 20,
  min_stock: 5,
  unit_price: 8,
  total_value: 160,
  low_stock: false,
};

test("inventario: busca por unidad cruda y localizada", () => {
  assert.equal(matchesInventorySearch(lowItem, "caja", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "box", labelsEn), true);
  assert.equal(matchesInventorySearch(lowItem, "litro", labelsEs), false);
});

test("inventario: busca por precio con punto, coma y signo de moneda", () => {
  assert.equal(matchesInventorySearch(lowItem, "12.50", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "12,50", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "$12.50", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "37.50", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "99.99", labelsEs), false);
});

test("inventario: «stock bajo» solo encuentra artículos en alerta", () => {
  assert.equal(matchesInventorySearch(lowItem, "stock bajo", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "low stock", labelsEn), true);
  assert.equal(matchesInventorySearch(healthyItem, "stock bajo", labelsEs), false);
  assert.equal(matchesInventorySearch(healthyItem, "low stock", labelsEn), false);
});

test("inventario: combina términos y sigue buscando nombre/SKU sin acentos", () => {
  assert.equal(matchesInventorySearch(lowItem, "caja 12.50", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "camiseta basica", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "CAM-001", labelsEs), true);
  assert.equal(matchesInventorySearch(lowItem, "caja 99.99", labelsEs), false);
  assert.equal(matchesInventorySearch(lowItem, "", labelsEs), true);
});

test("inventario: la normalización unifica acentos y coma decimal", () => {
  assert.equal(normalizeInventorySearch("  MÍNIMO 12,50 "), "minimo 12.50");
});

test("inventario: busca por fecha de alta ISO y formateada (2026-12-20)", () => {
  const dated: InventorySearchItem = { ...lowItem, created_at: "2026-12-05T10:00:00Z" };
  const labelsDated: InventorySearchLabels = { ...labelsEs, formattedCreatedAt: "5 dic 2026" };
  assert.equal(matchesInventorySearch(dated, "2026-12", labelsDated), true);
  assert.equal(matchesInventorySearch(dated, "2026-12-05", labelsDated), true);
  assert.equal(matchesInventorySearch(dated, "dic 2026", labelsDated), true);
  assert.equal(matchesInventorySearch(dated, "2026-11", labelsDated), false);
  assert.equal(matchesInventorySearch(lowItem, "2026-12", labelsEs), false);
});
