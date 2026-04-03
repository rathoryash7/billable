import Link from "next/link";
import { redirect } from "next/navigation";

import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { LogoutButton } from "@/components/LogoutButton";
import { getAnalyticsBundle } from "@/lib/analytics";
import { getLowStockThreshold } from "@/lib/inventory";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export default async function ReportsPage() {
  const session = await getSession();
  if (!session?.sub) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { businessName: true },
  });
  if (!user) redirect("/login");

  const threshold = getLowStockThreshold();
  const [analytics, lowStockCount] = await Promise.all([
    getAnalyticsBundle(session.sub),
    prisma.product.count({
      where: {
        userId: session.sub,
        stockQuantity: { lte: threshold },
      },
    }),
  ]);

  const chartData = analytics.monthlySales.map(({ label, revenue }) => ({
    label,
    revenue,
  }));

  return (
    <div className="min-h-full bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Billable
            </p>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {user.businessName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex flex-wrap gap-2 text-sm">
              <Link
                href="/dashboard"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Dashboard
              </Link>
              <Link
                href="/products"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Products
              </Link>
              <Link
                href="/customers"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Customers
              </Link>
              <Link
                href="/invoices"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Invoices
              </Link>
              <span className="rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-1.5 font-medium text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900">
                Reports
              </span>
            </nav>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Analytics &amp; inventory
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Monthly sales from paid invoices; top products by line revenue (before
          tax); low-stock count uses threshold ≤ {threshold} units.
        </p>

        <section className="mt-8 grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Total sales
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
              {formatInr(analytics.totalSales)}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Pending
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-300">
              {formatInr(analytics.pendingPayments)}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Invoices
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
              {analytics.invoiceCount}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Low stock SKUs
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
              {lowStockCount}
            </p>
            <Link
              href="/products"
              className="mt-2 inline-block text-xs font-medium text-zinc-600 underline dark:text-zinc-400"
            >
              Manage products
            </Link>
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Monthly sales (paid)
          </h3>
          <div className="mt-6">
            <RevenueChart data={chartData} />
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Top products
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            By line revenue (sum of line subtotals across all invoices).
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase text-zinc-500">
                <tr>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Qty sold</th>
                  <th className="py-2 pr-3">Line revenue</th>
                </tr>
              </thead>
              <tbody>
                {analytics.topProducts.map((p) => (
                  <tr key={p.productId} className="border-t border-zinc-200">
                    <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-50">
                      {p.name}
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-zinc-700 dark:text-zinc-200">
                      {p.quantitySold}
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-zinc-700 dark:text-zinc-200">
                      {formatInr(p.lineRevenue)}
                    </td>
                  </tr>
                ))}
                {analytics.topProducts.length === 0 ? (
                  <tr>
                    <td
                      className="py-8 text-sm text-zinc-500"
                      colSpan={3}
                    >
                      No invoice line items yet. Create invoices to see top
                      products.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
