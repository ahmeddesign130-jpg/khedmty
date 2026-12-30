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
      if (!window.PublicKeyCredential) throw new Error("This browser or device does not support passkeys.");
      const optionsResponse = await fetch("/api/auth/passkey/register/options", { method: "POST", credentials: "same-origin" });
      const options = await optionsResponse.json();
      if (!optionsResponse.ok) throw new Error(options.error || "Could not start the setup.");
      const credential = await startRegistration({ optionsJSON: options });
      const verifyResponse = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(credential),
      });
      const result = await verifyResponse.json();
      if (!verifyResponse.ok || !result.verified) throw new Error(result.error || "Could not save the passkey.");
      setMessage("This device is registered. You can use your fingerprint, face or screen lock the next time you sign in.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "The passkey setup did not finish.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="mt-7 rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
    <div className="text-2xl" aria-hidden="true">🔐</div>
    <h2 className="mt-3 text-xl font-black text-[#14213d]">Sign in with a passkey</h2>
    <p className="mt-2 text-sm leading-7 text-slate-600">Register this device once. After that you can sign in with your fingerprint, face or device screen lock.</p>
    <button type="button" onClick={register} disabled={busy || !supported} className="mt-4 min-h-12 w-full rounded-xl bg-orange-500 px-5 py-3 font-black text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
      {busy ? "Setting up the passkey..." : "Register this device"}
    </button>
    {!supported && <p className="mt-2 text-xs text-slate-500">Open the site in a modern browser that supports passkeys.</p>}
    {message && <p role="status" className="mt-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold leading-6 text-slate-700">{message}</p>}
  </section>;
}
