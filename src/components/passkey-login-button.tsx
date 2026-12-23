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
      if (!window.PublicKeyCredential) throw new Error("This browser does not support passkeys.");
      const optionsResponse = await fetch("/api/auth/passkey/authenticate/options", { method: "POST", credentials: "same-origin" });
      const options = await optionsResponse.json();
      if (!optionsResponse.ok) throw new Error(options.error || "Could not start the sign-in.");
      const credential = await startAuthentication({ optionsJSON: options });
      const verifyResponse = await fetch("/api/auth/passkey/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(credential),
      });
      const result = await verifyResponse.json();
      if (!verifyResponse.ok || !result.verified) throw new Error(result.error || "The check failed.");
      window.location.assign(result.redirect || "/services");
    } catch (err) {
      // The browser refuses before the server ever hears about it when no key on
      // this device belongs to this address. Say that plainly instead of showing
      // a raw browser error, and name the way back in.
      const name = err && typeof err === "object" && "name" in err ? String((err as { name?: unknown }).name) : "";
      if (name === "NotAllowedError") {
        setError("There is no passkey registered for this address on this device. If you created one before the site address changed, sign in with your password.");
      } else if (name === "SecurityError") {
        setError("The site address does not match the one the passkey was registered on. Sign in with your password or Google.");
      } else {
        setError(err instanceof Error ? err.message : "Could not sign in with the device passkey.");
      }
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" onClick={signIn} disabled={busy} className="gx-btn gx-btn-secondary gx-btn-block">
      <span aria-hidden="true">🔐</span>{busy ? "Checking this device..." : "Sign in with a passkey"}
    </button>
    {error && <p role="alert" className="gx-alert gx-alert-error" style={{marginTop:"var(--s-2)"}}>{error}</p>}
  </div>;
}
