import { NextResponse } from "next/server";

import { getAnalyticsBundle } from "@/lib/analytics";
import { jsonError } from "@/lib/api-response";
import { getLowStockThreshold } from "@/lib/inventory";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session?.sub) return jsonError("Unauthorized", 401);

  const data = await getAnalyticsBundle(session.sub);

  return NextResponse.json({
    monthlySales: data.monthlySales,
    topProducts: data.topProducts,
    totalSales: data.totalSales,
    pendingPayments: data.pendingPayments,
    invoiceCount: data.invoiceCount,
    lowStockThreshold: getLowStockThreshold(),
  });
}
