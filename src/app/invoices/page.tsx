"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

import { LogoutButton } from "@/components/LogoutButton";

type Product = {
  id: string;
  name: string;
  price: string;
  taxRate: string;
};

type Customer = {
  id: string;
  name: string;
  companyName: string | null;
};

type InvoiceListItem = {
  id: string;
  customer: { id: string; name: string; companyName: string | null };
  status: "PAID" | "UNPAID";
  totalAmount: string;
  taxAmount: string;
  createdAt: string;
};

type InvoiceDraftItem = { productId: string; quantity: string };

export default function InvoicesPage() {
  const [businessName, setBusinessName] = useState<string>("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<InvoiceListItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState<string>("");
  const [items, setItems] = useState<InvoiceDraftItem[]>([]);

  const selectedProductMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  async function fetchMe() {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) return;
    const data = (await res.json()) as { user: { businessName: string } };
    setBusinessName(data.user.businessName);
  }

  async function fetchProducts() {
    const res = await fetch("/api/products", { credentials: "include" });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to load products");
      return;
    }
    const data = (await res.json()) as Product[];
    setProducts(data.map((p) => ({ id: p.id, name: p.name, price: p.price, taxRate: p.taxRate })));
  }

  async function fetchCustomers() {
    const res = await fetch("/api/customers", { credentials: "include" });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to load customers");
      return;
    }
    const data = (await res.json()) as Array<{
      id: string;
      name: string;
      companyName: string | null;
    }>;
    setCustomers(data);
  }

  async function fetchInvoices() {
    const res = await fetch("/api/invoices", { credentials: "include" });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to load invoices");
      return;
    }
    const data = (await res.json()) as InvoiceListItem[];
    setInvoices(data);
  }

  useEffect(() => {
    void (async () => {
      setError(null);
      await fetchMe();
      await fetchProducts();
      await fetchCustomers();
      await fetchInvoices();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Initialize form defaults once we have data.
    if (!customerId && customers.length > 0) {
      setCustomerId(customers[0].id);
    }
    if (items.length === 0 && products.length > 0) {
      setItems([{ productId: products[0].id, quantity: "1" }]);
    }
  }, [customers, products, customerId, items.length]);

  function addItem() {
    const nextProductId = products[0]?.id ?? "";
    setItems((prev) => [...prev, { productId: nextProductId, quantity: "1" }]);
  }

  function updateItem(index: number, patch: Partial<InvoiceDraftItem>) {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    );
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleCreateInvoice(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      customerId,
      items: items.map((it) => ({
        productId: it.productId,
        quantity: Number(it.quantity),
      })),
    };

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to create invoice");
      return;
    }

    await fetchInvoices();
    // Reset draft to a clean state.
    if (customers[0]?.id) setCustomerId(customers[0].id);
    setItems(products[0] ? [{ productId: products[0].id, quantity: "1" }] : []);
  }

  async function updateInvoiceStatus(id: string, status: "PAID" | "UNPAID") {
    setError(null);
    const res = await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to update invoice status");
      return;
    }
    await fetchInvoices();
  }

  return (
    <div className="min-h-full bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Billable
            </p>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {businessName || "Invoices"}
            </h1>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Invoices
        </h2>

        {error ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </p>
        ) : null}

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.3fr]">
          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Create invoice
            </h3>

            <form onSubmit={handleCreateInvoice} className="mt-4 space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Customer
                </span>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                  required
                >
                  {customers.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name} {c.companyName ? `(${c.companyName})` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Line items
                  </p>
                  <button
                    type="button"
                    onClick={addItem}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                    disabled={products.length === 0}
                  >
                    + Add
                  </button>
                </div>

                {items.map((it, idx) => (
                  <div key={idx} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                    <div className="grid gap-3 sm:grid-cols-[1fr_0.6fr_auto] sm:items-end">
                      <label className="block">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                          Product
                        </span>
                        <select
                          value={it.productId}
                          onChange={(e) =>
                            updateItem(idx, { productId: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                          required
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                          Qty
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={it.quantity}
                          onChange={(e) =>
                            updateItem(idx, { quantity: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                          required
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:bg-zinc-900 dark:text-red-200 dark:hover:bg-red-950/20"
                        disabled={items.length <= 1}
                        title="Remove item"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      Unit:{" "}
                      ₹
                      {(() => {
                        const p = selectedProductMap.get(it.productId);
                        return p ? Number(p.price).toFixed(2) : "0.00";
                      })()}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || products.length === 0 || customers.length === 0}
                className="w-full rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                Create invoice
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Invoice list
            </h3>

            {loading ? (
              <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                Loading…
              </p>
            ) : null}

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2 pr-3">Tax</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-t border-zinc-200">
                      <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-50">
                        {inv.customer.name}
                        {inv.customer.companyName
                          ? ` (${inv.customer.companyName})`
                          : ""}
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          className={
                            inv.status === "PAID"
                              ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200"
                              : "rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
                          }
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-zinc-700 dark:text-zinc-200">
                        ₹{Number(inv.totalAmount).toFixed(2)}
                      </td>
                      <td className="py-2 pr-3 text-zinc-700 dark:text-zinc-200">
                        ₹{Number(inv.taxAmount).toFixed(2)}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                          <a
                            href={`/api/invoices/${inv.id}/pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex justify-center rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                          >
                            PDF
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              void updateInvoiceStatus(
                                inv.id,
                                inv.status === "PAID" ? "UNPAID" : "PAID",
                              )
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                          >
                            {inv.status === "PAID"
                              ? "Mark unpaid"
                              : "Mark paid"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && !loading ? (
                    <tr>
                      <td className="py-6 text-sm text-zinc-600" colSpan={5}>
                        No invoices yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

