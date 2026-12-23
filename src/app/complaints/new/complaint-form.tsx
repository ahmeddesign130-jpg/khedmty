"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

export type StoreOption = { id: string; name: string };

export function ComplaintForm({ stores }: { stores: StoreOption[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("store") ?? "";
  // A link from a store page picks that store. Without one the form asks, because
  // a complaint is always about a named shop and the office cannot act on "a store".
  const [storeId, setStoreId] = useState(stores.some((store) => store.id === requested) ? requested : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (!storeId) {
      setError("اختار المتجر اللي الشكوى ضده.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          subject: form.get("subject"),
          body: form.get("body"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذر إرسال الشكوى.");
      router.push("/complaints");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-3)" }}>
      {error ? <div className="gx-alert gx-alert-error">{error}</div> : null}
      <label>المتجر
        <select
          name="store"
          required
          value={storeId}
          onChange={(event) => setStoreId(event.target.value)}
          className="gx-input"
          style={{ marginTop: 6 }}
        >
          <option value="">اختار المتجر</option>
          {stores.map((store) => (
            <option key={store.id} value={store.id}>{store.name}</option>
          ))}
        </select>
      </label>
      <label>عنوان الشكوى
        <input name="subject" required minLength={4} className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <label>التفاصيل
        <textarea name="body" required minLength={20} rows={6} className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
        الشكوى تُراجع من إدارة تجاري. بيانات المتجر الرسمية لا تُشارك معك تلقائيًا، والقرار بيد الإدارة.
      </p>
      <button type="submit" className="gx-btn gx-btn-primary" disabled={busy}>{busy ? "جاري الإرسال…" : "إرسال الشكوى"}</button>
    </form>
  );
}

