"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TERMS_VERSION } from "@/lib/terms";
import { Icon } from "@/components/ui/icon";

/**
 * Step one: the account.
 *
 * Only what is needed to sign in and to reach the merchant later: a name, an
 * email, a password. Nothing about the store is asked here, because the store is
 * built after the subscription transfer is approved.
 */
export default function OpenStorePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const response = await fetch("/api/open-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName: form.get("ownerName"),
          phone: form.get("phone"),
          email: form.get("email"),
          password: form.get("password"),
          termsAccepted: form.get("termsAccepted") === "on",
          termsVersion: TERMS_VERSION,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "تعذر إنشاء الحساب.");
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
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 620, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--s-2)", marginBottom: "var(--s-3)" }}>
            <Link href="/" className="gx-brand" aria-label="تجاري">
              <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
              <span>تجاري</span>
            </Link>
          </div>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", margin: 0 }}>الخطوة ١ من ٣ · حساب التاجر</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, margin: "6px 0 var(--s-2)" }}>اعمل حسابك الأول</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            الحساب بس في الخطوة دي. بعد ما تدفع الاشتراك وتوافق الإدارة على التحويل، تكمّل بيانات متجرك:
            الاسم، رقم الواتساب، والعنوان اللي بتبيع منه.
          </p>

          {error ? <div className="gx-alert gx-alert-error" role="alert" style={{ marginBottom: "var(--s-3)" }}>{error}</div> : null}

          <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-3)" }}>
            <label>اسمك
              <input name="ownerName" className="gx-input" style={{ marginTop: 6 }} placeholder="اسم صاحب المتجر" autoComplete="name" />
            </label>
            <label>البريد الإلكتروني
              <input name="email" type="email" required className="gx-input" style={{ marginTop: 6 }} placeholder="name@example.com" dir="ltr" autoComplete="email" />
              <span style={{ display: "block", color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginTop: 4 }}>
                ده اللي هنبلغك عليه بقرار المراجعة، وهو حساب الدخول بتاعك.
              </span>
            </label>
            <label>رقم الموبايل (اختياري)
              <input name="phone" inputMode="numeric" pattern="01[0-9]{9}" className="gx-input" style={{ marginTop: 6 }} placeholder="01xxxxxxxxx" dir="ltr" autoComplete="tel" />
            </label>
            <label>كلمة المرور
              <input name="password" type="password" required minLength={8} className="gx-input" style={{ marginTop: 6 }} placeholder="٨ أحرف على الأقل" dir="ltr" autoComplete="new-password" />
            </label>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "var(--text-sm)" }}>
              <input type="checkbox" name="termsAccepted" required style={{ marginTop: 4 }} />
              <span>
                أوافق على <Link href="/terms" className="gx-link">الشروط والأحكام</Link> وعلى أن بيانات المتجر تُراجع قبل نشره.
              </span>
            </label>
            <button type="submit" className="gx-btn gx-btn-primary" disabled={busy} style={{ minHeight: 46 }}>
              {busy ? "جاري إنشاء الحساب…" : "إنشاء الحساب والانتقال للدفع"}
            </button>
          </form>

          <p style={{ marginTop: "var(--s-3)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            عندك حساب؟ <Link href="/login?next=/open-store/payment" className="gx-link">ادخل من هنا</Link>
          </p>
          <p style={{ marginTop: "var(--s-2)", color: "var(--ink-muted)", fontSize: "var(--text-xs)", display: "flex", gap: 6, alignItems: "center" }}>
            <Icon name="alert" size={16} /> مفيش متجر بيتعمل قبل ما الاشتراك يتدفع ويتقبل.
          </p>
        </div>
      </div>
    </main>
  );
}
