"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { uploadFile } from "@/lib/upload-client";

type Plan = { id: string; name: string; price: number; months: number };
type Destination = { label: string; number: string };

export default function PaymentStep({ plans, destination }: { plans: Plan[]; destination: Destination }) {
  const router = useRouter();
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(destination.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("تعذر النسخ. اكتب الرقم يدويًا.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!file) { setError("ارفع صورة إيصال التحويل أولًا."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("الإيصال يجب أن يكون صورة JPG أو PNG أو WEBP."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("حجم الصورة أكبر من ٨ ميجابايت."); return; }
    setBusy(true);
    try {
      const receiptPath = await uploadFile(file, "store-receipt", "الإيصال");

      const response = await fetch("/api/open-store/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, receiptUrl: receiptPath, reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذر إرسال الإيصال.");
      router.push("/open-store/status");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-3)" }}>
      {error ? <div className="gx-alert gx-alert-error">{error}</div> : null}

      <div style={{ display: "grid", gap: "var(--s-2)" }}>
        {plans.map((plan) => (
          <label key={plan.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", alignItems: "center", gap: "var(--s-3)", cursor: "pointer", borderColor: planId === plan.id ? "var(--accent)" : undefined }}>
            <input type="radio" name="plan" value={plan.id} checked={planId === plan.id} onChange={() => setPlanId(plan.id)} />
            <span style={{ fontWeight: 700 }}>{plan.name}</span>
            <span style={{ marginInlineStart: "auto", fontWeight: 800 }}>{plan.price} ج.م</span>
            <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{plan.months === 12 ? "١٢ شهر" : `${plan.months} شهر`}</span>
          </label>
        ))}
      </div>

      <div className="gx-card" style={{ padding: "var(--s-3)" }}>
        <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>حوّل المبلغ على {destination.label}</p>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--s-2)", marginTop: 6 }}>
          <strong style={{ fontSize: "var(--text-lg)", direction: "ltr" }}>{destination.number}</strong>
          <button type="button" className="gx-btn gx-btn-secondary" onClick={copyNumber}>{copied ? "تم النسخ" : "نسخ الرقم"}</button>
        </div>
      </div>

      <label>رقم العملية أو ملاحظة التحويل (اختياري)
        <input value={reference} onChange={(event) => setReference(event.target.value)} className="gx-input" style={{ marginTop: 6 }} />
      </label>

      <label>صورة الإيصال
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} style={{ marginTop: 6 }} />
      </label>

      <button type="submit" className="gx-btn gx-btn-primary" disabled={busy}>{busy ? "جاري الإرسال…" : "إرسال للمراجعة"}</button>
    </form>
  );
}
