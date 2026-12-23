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
      if (!response.ok) throw new Error(data.message || "تعذر تنفيذ الطلب.");
      router.refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تنفيذ الطلب.");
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
      setNotice("تمت إضافة المنتج. انشره ليظهر للعملاء.");
    }
  }

  return (
    <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
      {error ? <div className="gx-alert gx-alert-error">{error}</div> : null}
      {notice ? <div className="gx-alert gx-alert-ok">{notice}</div> : null}
      {suspended ? (
        <div className="gx-alert gx-alert-error">
          متجرك موقوف الآن ولا يراه العملاء. السبب: {suspendedReason || "غير مسجّل"}. لا يمكنك النشر أو البيع حتى يُعاد
          تفعيل المتجر، ومنتجاتك وأسعارك محفوظة كما هي.
        </div>
      ) : storeStatus !== "ACTIVE" ? (
        <div className="gx-alert gx-alert-warn">
          المتجر لم يُفعّل بعد، فالمنتجات المنشورة لا يراها العملاء حتى يتم اعتماد الاشتراك. يمكنك تجهيز القائمة الآن.
        </div>
      ) : null}

      <form onSubmit={add} style={{ display: "grid", gap: "var(--s-2)" }}>
        <input name="name" required minLength={2} placeholder="اسم المنتج" aria-label="اسم المنتج" className="gx-input" />
        <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
          <input name="price" required type="number" min={1} step={1} placeholder="السعر بالجنيه" aria-label="السعر" className="gx-input" style={{ flex: "1 1 160px" }} />
          <input name="unit" placeholder="الوحدة (قطعة، كيلو…)" aria-label="الوحدة" className="gx-input" style={{ flex: "1 1 160px" }} />
        </div>
        {categories.length ? (
          <select name="categoryId" defaultValue="" aria-label="القسم" className="gx-input">
            <option value="">بدون قسم</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        ) : null}
        <input name="description" placeholder="Short description (optional)" aria-label="الوصف" className="gx-input" />
        <input name="imageUrl" placeholder="رابط صورة عام يبدأ بـ https (اختياري)" aria-label="رابط الصورة" className="gx-input" />
        <button type="submit" className="gx-btn gx-btn-primary" disabled={busy || suspended}>
          {busy ? "Saving..." : "إضافة منتج"}
        </button>
      </form>

      {products.length === 0 ? (
        <p style={{ color: "var(--ink-muted)" }}>لا منتجات بعد. أضف أول منتج من النموذج أعلاه.</p>
      ) : (
        <div style={{ display: "grid", gap: "var(--s-2)" }}>
          {products.map((product) => (
            <div key={product.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
              <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                <strong>{product.name}</strong>
                <span>{product.price} ج.م</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{product.unit}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  {product.category?.name || "بدون قسم"}
                </span>
                <span className={`gx-chip ${product.isPublished ? "gx-chip-ok" : "gx-chip-warn"}`}>
                  {product.isPublished ? "منشور" : "Not published"}
                </span>
              </div>
              <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                {categories.length ? (
                  <select
                    className="gx-input"
                    aria-label={`قسم ${product.name}`}
                    defaultValue={product.categoryId || ""}
                    disabled={busy}
                    onChange={(event) =>
                      call(`/api/merchant/products/${product.id}`, "PATCH", { categoryId: event.target.value || null })
                    }
                    style={{ flex: "0 1 180px" }}
                  >
                    <option value="">بدون قسم</option>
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
                  {product.isPublished ? "إخفاء من المتجر" : "نشر في المتجر"}
                </button>
                <button
                  type="button"
                  className="gx-btn gx-btn-secondary"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(`حذف "${product.name}" من قائمة المنتجات؟`)) return;
                    call(`/api/merchant/products/${product.id}`, "DELETE");
                  }}
                >
                  حذف
                </button>
                {product.isPublished && storeStatus === "ACTIVE" ? (
                  <a className="gx-link" href={`/store/${encodeURIComponent(storeSlug)}`} target="_blank" rel="noreferrer">
                    عرض في المتجر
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
