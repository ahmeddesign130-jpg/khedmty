"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

function ComplaintForm() {
  const router = useRouter();
  const params = useSearchParams();
  const storeId = params.get("store") ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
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

export default function NewComplaintPage() {
  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 720, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>شكوى ضد متجر</h1>
          <Suspense fallback={null}>
            <ComplaintForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
