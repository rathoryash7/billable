import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

function decimalToNumber(
  d: Prisma.Decimal | null | undefined,
): number {
  if (d == null) return 0;
  return Number(d.toString());
}

export type MonthlyRevenuePoint = {
  monthKey: string;
  label: string;
  revenue: number;
};

export type DashboardStats = {
  totalSales: number;
  pendingPayments: number;
  invoiceCount: number;
  monthlyRevenue: MonthlyRevenuePoint[];
};

/**
 * Aggregates invoice metrics for the signed-in tenant.
 * - Total sales: sum of PAID invoice totals (recognized revenue).
 * - Pending payments: sum of UNPAID invoice totals.
 * - Chart: last 12 calendar months of PAID revenue by invoice date.
 */
export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const now = new Date();
  const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  twelveMonthsAgo.setHours(0, 0, 0, 0);

  const [paidSum, unpaidSum, invoiceCount, paidInvoices] = await Promise.all([
    prisma.invoice.aggregate({
      where: { userId, status: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.invoice.aggregate({
      where: { userId, status: "UNPAID" },
      _sum: { totalAmount: true },
    }),
    prisma.invoice.count({ where: { userId } }),
    prisma.invoice.findMany({
      where: {
        userId,
        status: "PAID",
        createdAt: { gte: twelveMonthsAgo },
      },
      select: { totalAmount: true, createdAt: true },
    }),
  ]);

  const monthlyMap = new Map<string, number>();
  for (const inv of paidInvoices) {
    const d = inv.createdAt;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const amt = decimalToNumber(inv.totalAmount);
    monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + amt);
  }

  const monthlyRevenue: MonthlyRevenuePoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleString("en-IN", {
      month: "short",
      year: "numeric",
    });
    monthlyRevenue.push({
      monthKey: key,
      label,
      revenue: monthlyMap.get(key) ?? 0,
    });
  }

  return {
    totalSales: decimalToNumber(paidSum._sum.totalAmount),
    pendingPayments: decimalToNumber(unpaidSum._sum.totalAmount),
    invoiceCount,
    monthlyRevenue,
  };
}
