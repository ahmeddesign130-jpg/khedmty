"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Product = {
  id: string;
  name: string;
  description: string | null;
  unit: string;
  price: number;
  imageUrl: string | null;
  isPublished: boolean;
  categoryId: string | null;
  category: { name: string } | null;
};

type Category = { id: string; name: string };

/**
 * The merchant's product list and the one form that adds to it.
 *
 * Every action goes through the API, which resolves the store from the session:
 * the page never sends a store id, and a price is validated on the server.
 */
export default function ProductManager({
  products,
  categories,
  storeStatus,
  suspendedReason,
  storeSlug,
}: {
  products: Product[];
  categories: Category[];
  storeStatus: string;
  suspendedReason?: string | null;
  storeSlug: string;
}) {
  // A suspended store is dark: nothing here can be published or sold until the
  // platform puts it back, and the merchant is told why.
  const suspended = storeStatus === "SUSPENDED";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "The request could not be completed.");
      router.refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const ok = await call("/api/merchant/products", "POST", {
      name: String(data.get("name") || ""),
      description: String(data.get("description") || ""),
      unit: String(data.get("unit") || ""),
      price: Number(data.get("price")),
      imageUrl: String(data.get("imageUrl") || ""),
      categoryId: String(data.get("categoryId") || "") || null,
    });
    if (ok) {
      form.reset();
      setNotice("Product added. Publish it to show it to customers.");
    }
  }

  return (
    <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
      {error ? <div className="gx-alert gx-alert-error">{error}</div> : null}
      {notice ? <div className="gx-alert gx-alert-ok">{notice}</div> : null}
      {suspended ? (
        <div className="gx-alert gx-alert-error">
          Your store is suspended and customers cannot see it. Reason: {suspendedReason || "Not listed"}. You cannot publish or sell until the store is active again, and your products and prices stay as they are.
        </div>
      ) : storeStatus !== "ACTIVE" ? (
        <div className="gx-alert gx-alert-warn">
          The store is not active yet, so customers do not see published products until the subscription is approved. You can prepare the list now.
        </div>
      ) : null}

      <form onSubmit={add} style={{ display: "grid", gap: "var(--s-2)" }}>
        <input name="name" required minLength={2} placeholder="Product name" aria-label="Product name" className="gx-input" />
        <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
          <input name="price" required type="number" min={1} step={1} placeholder="Price in pounds" aria-label="Price" className="gx-input" style={{ flex: "1 1 160px" }} />
          <input name="unit" placeholder="Unit (piece, kilo...)" aria-label="Unit" className="gx-input" style={{ flex: "1 1 160px" }} />
        </div>
        {categories.length ? (
          <select name="categoryId" defaultValue="" aria-label="Category" className="gx-input">
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        ) : null}
        <input name="description" placeholder="Short description (optional)" aria-label="Description" className="gx-input" />
        <input name="imageUrl" placeholder="Public image link starting with https (optional)" aria-label="Image link" className="gx-input" />
        <button type="submit" className="gx-btn gx-btn-primary" disabled={busy || suspended}>
          {busy ? "Saving..." : "Add a product"}
        </button>
      </form>

      {products.length === 0 ? (
        <p style={{ color: "var(--ink-muted)" }}>No products yet. Add the first one with the form above.</p>
      ) : (
        <div style={{ display: "grid", gap: "var(--s-2)" }}>
          {products.map((product) => (
            <div key={product.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
              <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                <strong>{product.name}</strong>
                <span>EGP {product.price}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{product.unit}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  {product.category?.name || "No category"}
                </span>
                <span className={`gx-chip ${product.isPublished ? "gx-chip-ok" : "gx-chip-warn"}`}>
                  {product.isPublished ? "Published" : "Not published"}
                </span>
              </div>
              <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                {categories.length ? (
                  <select
                    className="gx-input"
                    aria-label={`Category for ${product.name}`}
                    defaultValue={product.categoryId || ""}
                    disabled={busy}
                    onChange={(event) =>
                      call(`/api/merchant/products/${product.id}`, "PATCH", { categoryId: event.target.value || null })
                    }
                    style={{ flex: "0 1 180px" }}
                  >
                    <option value="">No category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                ) : null}
                <button
                  type="button"
                  className="gx-btn gx-btn-secondary"
                  disabled={busy || suspended}
                  onClick={() => call(`/api/merchant/products/${product.id}`, "PATCH", { isPublished: !product.isPublished })}
                >
                  {product.isPublished ? "Hide from the store" : "Publish in the store"}
                </button>
                <button
                  type="button"
                  className="gx-btn gx-btn-secondary"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(`Delete "${product.name}" from the product list?`)) return;
                    call(`/api/merchant/products/${product.id}`, "DELETE");
                  }}
                >
                  Delete
                </button>
                {product.isPublished && storeStatus === "ACTIVE" ? (
                  <a className="gx-link" href={`/store/${encodeURIComponent(storeSlug)}`} target="_blank" rel="noreferrer">
                    View in the store
                  </a>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
