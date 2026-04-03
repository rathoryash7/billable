/** Alert when on-hand quantity is at or below this threshold (inclusive). */
export function getLowStockThreshold(): number {
  const raw = process.env.LOW_STOCK_THRESHOLD;
  if (raw === undefined || raw === "") return 10;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 10;
}

export function isLowStock(
  stockQuantity: number,
  threshold = getLowStockThreshold(),
): boolean {
  return stockQuantity <= threshold;
}
