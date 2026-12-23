"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { prisma } from "@/lib/prisma";
import { PUBLIC_STORE } from "@/lib/public-store";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";

type StoreOption = { id: string; name: string };

function ComplaintForm({ stores }: { stores: StoreOption[] }) {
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

export default async function NewComplaintPage() {
  // Filling a form and being refused at the end is a wasted minute. A visitor is
  // told up front that a complaint needs an account, and why.
  const user = await getCurrentUser();
  // Only shops the public can see: a complaint about a test store would land on
  // an account nobody watches.
  let stores: StoreOption[] = [];
  try {
    stores = await prisma.store.findMany({
      where: PUBLIC_STORE,
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true },
    });
  } catch {
    stores = [];
  }

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 720, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>شكوى ضد متجر</h1>
          {user ? (
            <Suspense fallback={null}>
              <ComplaintForm stores={stores} />
            </Suspense>
          ) : (
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", lineHeight: 1.9 }}>
              الشكوى محتاجة حساب على تجاري، عشان الإدارة تعرف ترجع لك بقرارها.{" "}
              <Link href="/login?next=/complaints/new" className="gx-link">ادخل من هنا</Link>{" "}
              أو{" "}
              <Link href="/register" className="gx-link">اعمل حساب جديد</Link>.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
