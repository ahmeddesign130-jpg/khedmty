"use client";

import { useEffect, useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";

export function PasskeyManager() {
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { setSupported(typeof window !== "undefined" && !!window.PublicKeyCredential); }, []);
  async function register() {
    setBusy(true);
    setMessage("");
    try {
      if (!window.PublicKeyCredential) throw new Error("المتصفح أو الجهاز لا يدعم مفاتيح الدخول.");
      const optionsResponse = await fetch("/api/auth/passkey/register/options", { method: "POST", credentials: "same-origin" });
      const options = await optionsResponse.json();
      if (!optionsResponse.ok) throw new Error(options.error || "تعذر بدء الإعداد.");
      const credential = await startRegistration({ optionsJSON: options });
      const verifyResponse = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(credential),
      });
      const result = await verifyResponse.json();
      if (!verifyResponse.ok || !result.verified) throw new Error(result.error || "تعذر حفظ مفتاح الدخول.");
      setMessage("تم تسجيل هذا الجهاز بنجاح. يمكنك استخدام البصمة أو الوجه أو قفل الشاشة عند تسجيل الدخول.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "لم يكتمل إعداد مفتاح الدخول.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="mt-7 rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
    <div className="text-2xl" aria-hidden="true">🔐</div>
    <h2 className="mt-3 text-xl font-black text-[#14213d]">الدخول بالبصمة أو قفل الشاشة</h2>
    <p className="mt-2 text-sm leading-7 text-slate-600">سجّل هذا الجهاز مرة واحدة. بعد ذلك يمكنك الدخول باستخدام بصمة الإصبع أو التعرّف على الوجه أو رمز قفل الجهاز، حسب ما يدعمه جهازك ومتصفحك.</p>
    <button type="button" onClick={register} disabled={busy || !supported} className="mt-4 min-h-12 w-full rounded-xl bg-orange-500 px-5 py-3 font-black text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
      {busy ? "جارٍ إعداد مفتاح الدخول..." : "تسجيل هذا الجهاز"}
    </button>
    {!supported && <p className="mt-2 text-xs text-slate-500">افتح الموقع من متصفح حديث يدعم مفاتيح الدخول.</p>}
    {message && <p role="status" className="mt-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold leading-6 text-slate-700">{message}</p>}
  </section>;
}
