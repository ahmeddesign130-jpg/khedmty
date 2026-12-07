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
      setError(err instanceof Error ? err.message : "تعذر تسجيل الدخول بمفتاح الجهاز.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="mt-3">
    <button type="button" onClick={signIn} disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3.5 text-[15px] font-bold text-[#14213d] transition hover:bg-orange-100 disabled:opacity-60">
      <span aria-hidden="true">🔐</span>{busy ? "جارٍ التحقق من الجهاز..." : "الدخول بالبصمة أو قفل الشاشة"}
    </button>
    {error && <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  </div>;
}
