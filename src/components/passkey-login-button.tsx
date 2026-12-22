"use client";

import { useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";

export function PasskeyLoginButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signIn() {
    setBusy(true);
    setError("");
    try {
      if (!window.PublicKeyCredential) throw new Error("هذا المتصفح لا يدعم مفاتيح الدخول.");
      const optionsResponse = await fetch("/api/auth/passkey/authenticate/options", { method: "POST", credentials: "same-origin" });
      const options = await optionsResponse.json();
      if (!optionsResponse.ok) throw new Error(options.error || "تعذر بدء تسجيل الدخول.");
      const credential = await startAuthentication({ optionsJSON: options });
      const verifyResponse = await fetch("/api/auth/passkey/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(credential),
      });
      const result = await verifyResponse.json();
      if (!verifyResponse.ok || !result.verified) throw new Error(result.error || "فشل التحقق.");
      window.location.assign(result.redirect || "/services");
    } catch (err) {
      // The browser refuses before the server ever hears about it when no key on
      // this device belongs to this address. Say that plainly instead of showing
      // a raw browser error, and name the way back in.
      const name = err && typeof err === "object" && "name" in err ? String((err as { name?: unknown }).name) : "";
      if (name === "NotAllowedError") {
        setError("لا يوجد مفتاح دخول مسجّل لهذا العنوان على هذا الجهاز. إن كنت أنشأته قبل تغيير عنوان الموقع، ادخل بكلمة المرور أو جوجل، ثم أضف مفتاحًا جديدًا من إعدادات حسابك.");
      } else if (name === "SecurityError") {
        setError("عنوان الموقع لا يطابق العنوان الذي سُجّل عليه مفتاح الدخول. ادخل بكلمة المرور أو جوجل.");
      } else {
        setError(err instanceof Error ? err.message : "تعذر تسجيل الدخول بمفتاح الجهاز.");
      }
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" onClick={signIn} disabled={busy} className="gx-btn gx-btn-secondary gx-btn-block">
      <span aria-hidden="true">🔐</span>{busy ? "جارٍ التحقق من الجهاز..." : "الدخول بالبصمة أو قفل الشاشة"}
    </button>
    {error && <p role="alert" className="gx-alert gx-alert-error" style={{marginTop:"var(--s-2)"}}>{error}</p>}
  </div>;
}
