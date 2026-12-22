"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { TERMS_VERSION } from "@/lib/terms";

const CATEGORIES = ["بقالة وسوبر ماركت", "ملابس وأحذية", "إلكترونيات", "مطاعم ومشروبات", "صيدلية", "أدوات منزلية", "مستحضرات تجميل", "أخرى"];

/**
 * Step one: the store's details, and the account with them.
 *
 * Nothing exists before this form is sent, which is the order the owner asked
 * for. The logo uploads with the new session, so it is part of the store rather
 * than something bolted on later.
 */
export default function OpenStorePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  // null until the answer arrives, so the form is never blocked on a guess.
  const [storageReady, setStorageReady] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/storage/status")
      .then((response) => response.json())
      .then((data) => { if (alive) setStorageReady(Boolean(data.ready)); })
      .catch(() => { if (alive) setStorageReady(null); });
    return () => { alive = false; };
  }, []);

  /**
   * One file up, one stored value back.
   *
   * The server decides where the file goes and hands back a ticket: Cloudinary
   * takes a signed POST straight from the browser (so a phone photo never goes
   * through a function), and the older Supabase path is a signed PUT. The
   * stored value is a public URL for a logo and a private asset id for an ID.
   */
  async function uploadFile(file: File, kind: string, label: string): Promise<string> {
    const ticket = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name: file.name, mimeType: file.type, size: file.size }),
    }).then((r) => r.json());
    if (!ticket.uploadUrl) throw new Error(ticket.message || `تعذر تجهيز رفع ${label}.`);

    if (ticket.provider === "cloudinary") {
      const body = new FormData();
      for (const [key, value] of Object.entries(ticket.fields || {})) body.append(key, String(value));
      body.append("file", file);
      const response = await fetch(ticket.uploadUrl, { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error?.message || `فشل رفع ${label}.`);
      const stored = ticket.store === "secure_url" ? data.secure_url : data.public_id;
      if (!stored) throw new Error(`لم يُعِد التخزين مسار ${label}.`);
      return String(stored);
    }

    const upload = await fetch(ticket.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    if (!upload.ok) throw new Error(`فشل رفع ${label}.`);
    return String(ticket.objectPath || "");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (!idFront || !idBack) { setError("صوّر البطاقة من الوش والضهر وارفعهم الاتنين."); return; }
    if (storageReady === false) { setError("رفع الملفات متوقف الآن على المنصة، حاول بعد قليل."); return; }
    setBusy(true);
    try {
      const payload = Object.fromEntries(form.entries()) as Record<string, unknown>;
      const response = await fetch("/api/open-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          termsAccepted: form.get("termsAccepted") === "on",
          termsVersion: TERMS_VERSION,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذر إنشاء المتجر.");

      if (logo) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(logo.type)) throw new Error("اللوجو يجب أن يكون صورة JPG أو PNG أو WEBP.");
        if (logo.size > 8 * 1024 * 1024) throw new Error("حجم اللوجو أكبر من ٨ ميجابايت.");
        const logoPath = await uploadFile(logo, "store-logo", "اللوجو");
        await fetch("/api/open-store/logo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ logoUrl: logoPath }),
        });
      }

      // The ID goes up only after the store exists, and only into that store's
      // own folder. Both sides are required; the server checks the paths again.
      const uploadId = async (file: File, kind: string) => {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("صور البطاقة يجب أن تكون JPG أو PNG أو WEBP.");
        if (file.size > 8 * 1024 * 1024) throw new Error("حجم صورة البطاقة أكبر من ٨ ميجابايت.");
        return uploadFile(file, kind, "صورة البطاقة");
      };
      const [frontPath, backPath] = await Promise.all([
        uploadId(idFront, "store-id-front"),
        uploadId(idBack, "store-id-back"),
      ]);
      const identity = await fetch("/api/open-store/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frontPath, backPath }),
      });
      if (!identity.ok) {
        const data = await identity.json().catch(() => ({}));
        throw new Error(data.message || "تعذر حفظ صور البطاقة.");
      }

      router.push("/open-store/payment");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>الخطوة ١ من ٣</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>بيانات المتجر</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            اكتب بيانات متجرك أولًا. بعدها تختار الخطة وترفع إيصال التحويل، ويُراجع المتجر قبل أن يظهر للعملاء.
          </p>

          {error ? <div className="gx-alert gx-alert-error" style={{ marginBottom: "var(--s-3)" }}>{error}</div> : null}
          {storageReady === false ? (
            <div className="gx-alert gx-alert-warn" style={{ marginBottom: "var(--s-3)" }}>
              رفع الملفات متوقف على المنصة الآن، وصور البطاقة واللوجو لا يمكن حفظهما. لا تبدأ في ملء البيانات حتى يعود الرفع.
            </div>
          ) : null}

          <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-3)" }}>
            <label>اسم المتجر
              <input name="name" required minLength={2} className="gx-input" style={{ marginTop: 6 }} placeholder="مثال: بقالة النور" />
            </label>
            <label>اسمك
              <input name="ownerName" className="gx-input" style={{ marginTop: 6 }} placeholder="اسم صاحب المتجر" />
            </label>
            <label>النشاط
              <select name="category" className="gx-input" style={{ marginTop: 6 }} defaultValue={CATEGORIES[0]}>
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label>وصف قصير
              <textarea name="description" rows={3} className="gx-input" style={{ marginTop: 6 }} placeholder="إيه اللي بتبيعه؟" />
            </label>
            <label>العنوان
              <input name="address" required className="gx-input" style={{ marginTop: 6 }} placeholder="الشارع والمنطقة" />
            </label>
            <label>المدينة
              <input name="city" className="gx-input" style={{ marginTop: 6 }} placeholder="الإسماعيلية" />
            </label>
            <label>رقم الموبايل
              <input name="phone" required inputMode="numeric" pattern="01[0-9]{9}" className="gx-input" style={{ marginTop: 6 }} placeholder="01xxxxxxxxx" dir="ltr" />
            </label>
            <label>البريد الإلكتروني
              <input name="email" type="email" required className="gx-input" style={{ marginTop: 6 }} placeholder="name@example.com" dir="ltr" />
            </label>
            <label>كلمة المرور
              <input name="password" type="password" required minLength={8} className="gx-input" style={{ marginTop: 6 }} placeholder="٨ أحرف على الأقل" dir="ltr" />
            </label>
            <fieldset style={{ border: "1px solid var(--border)", borderRadius: "var(--r-md)", padding: "var(--s-3)" }}>
              <legend style={{ fontWeight: 700, padding: "0 6px" }}>صورة البطاقة (مطلوبة)</legend>
              <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-2)" }}>
                ترفعها للمراجعة فقط. متشوفهاش في صفحة متجرك ولا للعملاء، ومحدش يفتحها غير الإدارة.
              </p>
              <label>الوش
                <input type="file" required accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdFront(event.target.files?.[0] ?? null)} style={{ marginTop: 6 }} />
              </label>
              <label style={{ display: "block", marginTop: "var(--s-2)" }}>الضهر
                <input type="file" required accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdBack(event.target.files?.[0] ?? null)} style={{ marginTop: 6 }} />
              </label>
            </fieldset>
            <label>لوجو المتجر (اختياري)
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} style={{ marginTop: 6 }} />
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" name="termsAccepted" required style={{ marginTop: 4 }} />
              <span style={{ fontSize: "var(--text-sm)" }}>
                أوافق على <Link className="gx-link" href="/terms" target="_blank">الشروط والأحكام</Link>، وعلى رفع صورتي البطاقة لمراجعة الإدارة.
              </span>
            </label>

            <button type="submit" className="gx-btn gx-btn-primary" disabled={busy} style={{ marginTop: "var(--s-2)" }}>
              {busy ? "جاري الحفظ…" : "التالي: اختيار الخطة"}
            </button>
          </form>

          <p style={{ marginTop: "var(--s-4)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            عندك حساب بالفعل؟ <Link className="gx-link" href="/login">سجّل الدخول</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
