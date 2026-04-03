import { getDashboardStats } from "@/lib/dashboard-stats";
import { prisma } from "@/lib/prisma";

export type TopProductRow = {
  productId: string;
  name: string;
  quantitySold: number;
  /** Sum of line subtotals (pre-tax) across all invoices */
  lineRevenue: number;
};

/**
 * Best-selling products by line revenue (sum of invoice line `total` before invoice-level tax).
 */
export async function getTopProducts(
  userId: string,
  limit = 10,
): Promise<TopProductRow[]> {
  const items = await prisma.invoiceItem.findMany({
    where: { invoice: { userId } },
    select: {
      quantity: true,
      total: true,
      product: { select: { id: true, name: true } },
    },
  });

  const map = new Map<
    string,
    { name: string; quantitySold: number; lineRevenue: number }
  >();

  for (const row of items) {
    const id = row.product.id;
    const amt = Number(row.total.toString());
    const prev = map.get(id);
    if (!prev) {
      map.set(id, {
        name: row.product.name,
        quantitySold: row.quantity,
        lineRevenue: amt,
      });
    } else {
      prev.quantitySold += row.quantity;
      prev.lineRevenue += amt;
    }
  }

  return [...map.entries()]
    .map(([productId, v]) => ({
      productId,
      name: v.name,
      quantitySold: v.quantitySold,
      lineRevenue: v.lineRevenue,
    }))
    .sort((a, b) => b.lineRevenue - a.lineRevenue)
    .slice(0, limit);
}

export async function getAnalyticsBundle(userId: string) {
  const [stats, topProducts] = await Promise.all([
    getDashboardStats(userId),
    getTopProducts(userId, 10),
  ]);

  return {
    monthlySales: stats.monthlyRevenue,
    topProducts,
    totalSales: stats.totalSales,
    pendingPayments: stats.pendingPayments,
    invoiceCount: stats.invoiceCount,
  };
}
