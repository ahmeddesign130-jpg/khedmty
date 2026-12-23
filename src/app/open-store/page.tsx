"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TERMS_VERSION } from "@/lib/terms";
import { Icon } from "@/components/ui/icon";
import { MerchantHeader } from "@/components/merchant-header";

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
  // Set when the email already has an account but the password did not match it:
  // the form then offers the one other way to prove the account is theirs.
  const [existing, setExisting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      setEmail(String(form.get("email") || "").trim());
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
      if (!response.ok) {
        if (data.code === "EMAIL_TAKEN") {
          setExisting(true);
          setError("");
          setBusy(false);
          return;
        }
        throw new Error(data.message || "Could not create the account.");
      }
      router.push(data.next || "/open-store/payment");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 620, margin: "0 auto" }}>
          <MerchantHeader />
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", margin: 0 }}>Step 1 of 3 · The merchant account</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, margin: "6px 0 var(--s-2)" }}>Create your account first</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            The account only, in this step. Once you pay the subscription and the team approves the transfer, you complete your store details:
            the name, the WhatsApp number and the address you sell from.
          </p>

          {error ? <div className="gx-alert gx-alert-error" role="alert" style={{ marginBottom: "var(--s-3)" }}>{error}</div> : null}

          {existing ? (
            <div className="gx-card" style={{ padding: "var(--s-3)", marginBottom: "var(--s-3)", display: "grid", gap: "var(--s-2)", borderColor: "var(--accent)" }}>
              <strong style={{ color: "var(--ink-strong)" }}>This email already has an account</strong>
              <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                Continue with the Google account on the same email, or enter the right password above. Either one proves the account is yours, then you go straight on to payment.
              </p>
              <a className="gx-btn gx-btn-primary" href="/api/auth/google?intent=login&next=/open-store/payment" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="users" size={18} /> Continue with a Google account
              </a>
              <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                We take the email from Google once Google confirms it is yours, and link it to the existing account. Nobody can continue on an email that is not theirs.
              </span>
            </div>
          ) : null}

          <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-3)" }}>
            <label>Your name
              <input name="ownerName" className="gx-input" style={{ marginTop: 6 }} placeholder="Store owner name" autoComplete="name" />
            </label>
            <label>Email
              <input name="email" type="email" required className="gx-input" style={{ marginTop: 6 }} placeholder="name@example.com" dir="ltr" autoComplete="email" />
              <span style={{ display: "block", color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginTop: 4 }}>
                This is where we tell you the review decision, and it is the account you sign in with.
              </span>
            </label>
            <label>Mobile number (optional)
              <input name="phone" inputMode="numeric" pattern="01[0-9]{9}" className="gx-input" style={{ marginTop: 6 }} placeholder="01xxxxxxxxx" dir="ltr" autoComplete="tel" />
            </label>
            <label>Password
              <span className="password-field">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  className="gx-input"
                  placeholder="At least 8 characters"
                  dir="ltr"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-eye"
                  onClick={() => setShowPassword((old) => !old)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={20} />
                </button>
              </span>
            </label>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "var(--text-sm)" }}>
              <input type="checkbox" name="termsAccepted" required style={{ marginTop: 4 }} />
              <span>
                I accept <Link href="/terms" className="gx-link">Terms and conditions</Link> and that the store details are reviewed before it goes live.
              </span>
            </label>
            <button type="submit" className="gx-btn gx-btn-primary" disabled={busy} style={{ minHeight: 46 }}>
              {busy ? "Creating the account..." : "Create the account and go to payment"}
            </button>
          </form>

          <p style={{ marginTop: "var(--s-3)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            Already have an account? <Link href="/login?next=/open-store/payment" className="gx-link">Sign in here</Link>
          </p>
          <p style={{ marginTop: "var(--s-2)", color: "var(--ink-muted)", fontSize: "var(--text-xs)", display: "flex", gap: 6, alignItems: "center" }}>
            <Icon name="alert" size={16} /> No store is created before the subscription is paid and accepted.
          </p>
        </div>
      </div>
    </main>
  );
}
