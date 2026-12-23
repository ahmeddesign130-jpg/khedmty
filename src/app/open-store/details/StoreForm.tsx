"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { uploadFile } from "@/lib/upload-client";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/**
 * The store's own details, once the money is settled.
 *
 * The two ID photos are still part of opening a shop, exactly as before: the
 * difference is that they arrive after the transfer is approved, with the name,
 * the WhatsApp number and the address the customers will see.
 */
export default function StoreForm() {
  const router = useRouter();
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function check(file: File | null, label: string) {
    if (!file) return `${label} مطلوبة.`;
    if (!ACCEPTED.includes(file.type)) return `${label} لازم تكون JPG أو PNG أو WEBP.`;
    if (file.size > 8 * 1024 * 1024) return `${label} أكبر من ٨ ميجابايت.`;
    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    for (const [file, label] of [[idFront, "صورة البطاقة من الوش"], [idBack, "صورة البطاقة من الضهر"]] as const) {
      const problem = check(file, label);
      if (problem) { setError(problem); return; }
    }
    setBusy(true);
    try {
      const [frontPath, backPath] = await Promise.all([
        uploadFile(idFront as File, "store-id-front", "صورة البطاقة"),
        uploadFile(idBack as File, "store-id-back", "صورة البطاقة"),
      ]);
      let logoUrl = "";
      if (logo) {
        const problem = check(logo, "اللوجو");
        if (problem) throw new Error(problem);
        logoUrl = await uploadFile(logo, "store-logo", "اللوجو");
      }
      const response = await fetch("/api/open-store/create-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          whatsapp: form.get("whatsapp"),
          address: form.get("address"),
          city: form.get("city"),
          description: form.get("description"),
          idFrontPath: frontPath,
          idBackPath: backPath,
          logoUrl,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "تعذر إنشاء المتجر.");
      router.push("/open-store/status");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="gx-card pay-block" style={{ maxWidth: 720 }} noValidate>
      {error ? <div className="gx-alert gx-alert-error" role="alert">{error}</div> : null}

      <div className="pay-block-head">
        <span className="pay-num" aria-hidden="true">١</span>
        <h2>بيانات المتجر</h2>
        <span>دي الحاجات اللي العملاء هيشوفوها في الموقع.</span>
      </div>

      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="store-name">اسم المتجر</label>
          <input id="store-name" name="name" className="gx-input" required minLength={2} maxLength={60} placeholder="مثال: بقالة النور" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-whatsapp">رقم واتساب يظهر للعملاء</label>
          <input id="store-whatsapp" name="whatsapp" className="gx-input" required inputMode="numeric" pattern="01[0-9]{9}" maxLength={11} placeholder="01xxxxxxxxx" dir="ltr" />
          <small>العميل بيكلّمك منه على واتساب من صفحة المتجر والمنتج.</small>
        </div>
        <div className="pay-field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="store-address">عنوان المكان اللي بتبيع منه</label>
          <input id="store-address" name="address" className="gx-input" required minLength={6} maxLength={200} placeholder="الشارع والمنطقة ورقم المبنى" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-city">المدينة</label>
          <input id="store-city" name="city" className="gx-input" maxLength={40} placeholder="الإسماعيلية" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-desc">وصف قصير (اختياري)</label>
          <input id="store-desc" name="description" className="gx-input" maxLength={400} placeholder="إيه اللي بتبيعه؟" />
        </div>
      </div>

      <div className="pay-block-head" style={{ marginTop: "var(--s-2)" }}>
        <span className="pay-num" aria-hidden="true">٢</span>
        <h2>صور البطاقة</h2>
        <span>مطلوبة قبل ما المتجر يفتح، وبتبان للإدارة بس.</span>
      </div>
      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="id-front">البطاقة — الوش</label>
          <input id="id-front" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdFront(event.target.files?.[0] ?? null)} />
        </div>
        <div className="pay-field">
          <label htmlFor="id-back">البطاقة — الضهر</label>
          <input id="id-back" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdBack(event.target.files?.[0] ?? null)} />
        </div>
        <div className="pay-field">
          <label htmlFor="store-logo">لوجو المتجر (اختياري)</label>
          <input id="store-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} />
        </div>
      </div>

      <button type="submit" className="gx-btn gx-btn-primary" disabled={busy} style={{ minHeight: 46 }}>
        {busy ? "جاري فتح المتجر…" : "افتح المتجر"}
      </button>
      <p className="pay-legal" style={{ textAlign: "start" }}>
        أول ما تحفظ، المتجر يظهر للعملاء ويبدأ الاشتراك اللي دفعته.
      </p>
    </form>
  );
}
