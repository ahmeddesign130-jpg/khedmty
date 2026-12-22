"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * What a person sees when a page could not be loaded.
 *
 * The session cookie is never cleared on this path, so the honest thing to say is
 * that the connection dropped and nothing was lost — not "Application error", and
 * never a login screen, which is what a failed session read used to produce.
 * The retry re-renders the page with the same session in place.
 */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[page] render_failed", { digest: error.digest, name: error.name });
  }, [error]);

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <main className="gx-public-main" style={{ maxWidth: 620, margin: "0 auto", padding: "var(--s-5) var(--s-4)" }}>
        <div className="gx-card" style={{ padding: "var(--s-5)", display: "grid", gap: "var(--s-3)" }}>
          <h1 style={{ margin: 0, fontSize: "var(--text-lg)", color: "var(--ink-strong)" }}>تعذر تحميل الصفحة</h1>
          <p style={{ margin: 0, color: "var(--ink-muted)", lineHeight: 1.9 }}>
            انقطع الاتصال بالخادم قبل أن تكتمل الصفحة. جلستك ما زالت قائمة ولم يتم تسجيل خروجك، ولم يتغيّر أي شيء في
            حسابك. جرّب مرة أخرى بعد لحظات.
          </p>
          <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
            <button type="button" className="gx-btn gx-btn-primary" onClick={() => reset()}>
              حاول مرة أخرى
            </button>
            <Link className="gx-btn gx-btn-secondary" href="/">
              الرئيسية
            </Link>
          </div>
          {error.digest ? (
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-xs)" }} dir="ltr">
              ref: {error.digest}
            </p>
          ) : null}
        </div>
      </main>
    </div>
  );
}
