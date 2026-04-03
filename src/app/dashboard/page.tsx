import Link from "next/link";
import { redirect } from "next/navigation";

import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { LogoutButton } from "@/components/LogoutButton";
import { getDashboardStats } from "@/lib/dashboard-stats";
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

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.sub) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { name: true, businessName: true, email: true },
  });

  if (!user) {
    redirect("/login");
  }

  const threshold = getLowStockThreshold();

  const [stats, lowStockCount, lowStockSamples] = await Promise.all([
    getDashboardStats(session.sub),
    prisma.product.count({
      where: {
        userId: session.sub,
        stockQuantity: { lte: threshold },
      },
    }),
    prisma.product.findMany({
      where: {
        userId: session.sub,
        stockQuantity: { lte: threshold },
      },
      orderBy: { stockQuantity: "asc" },
      take: 5,
      select: { id: true, name: true, stockQuantity: true },
    }),
  ]);

  const chartData = stats.monthlyRevenue.map(({ label, revenue }) => ({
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
              <Link
                href="/reports"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Reports
              </Link>
            </nav>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Signed in as{" "}
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {user.name}
          </span>{" "}
          ({user.email})
        </p>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Total sales
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
              {formatInr(stats.totalSales)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Sum of paid invoices (all time)
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Pending payments
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-300">
              {formatInr(stats.pendingPayments)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Unpaid invoice totals
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Invoices
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
              {stats.invoiceCount}
            </p>
            <p className="mt-1 text-xs text-zinc-500">All statuses</p>
          </div>
        </section>

        {lowStockCount > 0 ? (
          <section className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-amber-900 dark:text-amber-100">
                  Low stock alert
                </h2>
                <p className="mt-1 text-sm text-amber-800/90 dark:text-amber-200/90">
                  {lowStockCount} product{lowStockCount === 1 ? "" : "s"} at
                  or below {threshold} units.{" "}
                  <Link
                    href="/products"
                    className="font-medium underline underline-offset-2"
                  >
                    Review inventory
                  </Link>
                </p>
                <ul className="mt-3 list-inside list-disc text-sm text-amber-900 dark:text-amber-100">
                  {lowStockSamples.map((p) => (
                    <li key={p.id}>
                      {p.name} — {p.stockQuantity} left
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ) : null}

        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Revenue trend
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Paid invoice amounts by month (last 12 months)
              </p>
            </div>
          </div>
          <div className="mt-6">
            <RevenueChart data={chartData} />
          </div>
        </section>
      </main>
    </div>
  );
}
