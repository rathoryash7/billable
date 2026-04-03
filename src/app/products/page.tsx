"use client";

import { useEffect, useState, type FormEvent } from "react";

import { LogoutButton } from "@/components/LogoutButton";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  stockQuantity: number;
  taxRate: string;
  createdAt: string;
  lowStock: boolean;
};

export default function ProductsPage() {
  const [businessName, setBusinessName] = useState<string>("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState<string>("");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [taxRate, setTaxRate] = useState("0");

  async function fetchMe() {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) return;
    const data = (await res.json()) as { user: { businessName: string } };
    setBusinessName(data.user.businessName);
  }

  async function fetchProducts() {
    setError(null);
    const res = await fetch("/api/products", { credentials: "include" });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to load products");
      return;
    }
    const data = (await res.json()) as Product[];
    setProducts(data);
  }

  useEffect(() => {
    void (async () => {
      await fetchMe();
      await fetchProducts();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const body = {
      name,
      description: description.trim() === "" ? null : description,
      price: Number(price),
      stockQuantity: Number(stockQuantity),
      taxRate: Number(taxRate),
    };

    const endpoint =
      mode === "create" ? "/api/products" : `/api/products/${editId}`;
    const method = mode === "create" ? "POST" : "PUT";

    const res = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to save product");
      return;
    }

    await fetchProducts();
    setMode("create");
    setEditId(null);
    setName("");
    setDescription("");
    setPrice("");
    setStockQuantity("0");
    setTaxRate("0");
  }

  function startEdit(p: Product) {
    setMode("edit");
    setEditId(p.id);
    setName(p.name);
    setDescription(p.description ?? "");
    setPrice(p.price);
    setStockQuantity(String(p.stockQuantity));
    setTaxRate(p.taxRate);
  }

  async function handleDelete(id: string) {
    setError(null);
    const res = await fetch(`/api/products/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      setError(data?.error ?? "Failed to delete product");
      return;
    }
    await fetchProducts();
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
              {businessName || "Products"}
            </h1>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Products
        </h2>

        {error ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </p>
        ) : null}

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.3fr]">
          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  {mode === "create" ? "Create product" : "Edit product"}
                </h3>
                {mode === "edit" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("create");
                      setEditId(null);
                      setName("");
                      setDescription("");
                      setPrice("");
                      setStockQuantity("0");
                      setTaxRate("0");
                    }}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>

              <label className="block">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Name
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Description
                </span>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Price
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Tax Rate (%)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                    required
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Stock Quantity
                </span>
                <input
                  type="number"
                  step="1"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-50"
                  required
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                {mode === "create" ? "Create product" : "Save changes"}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Your products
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
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Price</th>
                    <th className="py-2 pr-3">Tax</th>
                    <th className="py-2 pr-3">Stock</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-t border-zinc-200">
                      <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-50">
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {p.name}
                          {p.lowStock ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                              Low stock
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-zinc-700 dark:text-zinc-200">
                        ₹{Number(p.price).toFixed(2)}
                      </td>
                      <td className="py-2 pr-3 text-zinc-700 dark:text-zinc-200">
                        {Number(p.taxRate).toFixed(2)}%
                      </td>
                      <td
                        className={
                          p.lowStock
                            ? "py-2 pr-3 font-semibold text-amber-800 dark:text-amber-200"
                            : "py-2 pr-3 text-zinc-700 dark:text-zinc-200"
                        }
                      >
                        {p.stockQuantity}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(p.id)}
                            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:bg-zinc-900 dark:text-red-200 dark:hover:bg-red-950/20"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && !loading ? (
                    <tr>
                      <td className="py-6 text-sm text-zinc-600" colSpan={5}>
                        No products yet.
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

