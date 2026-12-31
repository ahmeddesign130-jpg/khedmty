import Link from "next/link";
import { ForgotPasswordNewForm } from "@/components/forgot-password-new-form";
import { Alert, Button } from "@/components/ui/primitives";

type Params = { step?: string; email?: string; error?: string; sent?: string };

export const metadata = { title: "Reset your password | Togarya" };

const errors: Record<string, string> = {
  email: "Enter a valid email address.",
  send: "Could not send the message. Check the email settings and try again.",
  wait: "Wait a minute before asking for a new code.",
  code: "Enter the 6-digit code.",
  expired: "The code has expired. Start a new code request.",
  locked: "Attempts stopped after 5 wrong tries.",
  wrong: "The code is incorrect. Try again.",
  limit: "Too many codes were requested for this account. Try again in an hour.",
  restart: "The verification expired. Start again.",
  password: "The password does not meet the rules, or the confirmation does not match.",
  server: "Something went wrong. Try again.",
};

const STEPS = [
  { key: "email", label: "Email" },
  { key: "verify", label: "Code" },
  { key: "new", label: "Password" },
];

/**
 * Recovering an account, in three steps, on the same card and the same controls
 * as signing in.
 *
 * The emailed code is the one thing that proves the account, and it is enough on
 * its own. The phone step that used to sit after it asked the person to type the
 * number already on the account and compared the two: nothing was sent, so it
 * proved nothing that the email had not already proved, and an account with no
 * number saved could never get past it. It is gone.
 */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const step = p.step || "email";

  return (
    <main dir="ltr" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>Reset your password</h1>
        <p className="gx-auth-sub">We confirm you own the account in stages before the password changes.</p>

        <div className="gx-auth-steps">
          {STEPS.map((item) => (
            <span key={item.key} className={step === item.key ? "is-current" : undefined}>
              {item.label}
            </span>
          ))}
        </div>

        {p.error ? <Alert tone="error">{errors[p.error] || errors.server}</Alert> : null}
        {p.sent === "1" ? <Alert tone="ok">If the email is registered and confirmed, a message with the verification code is on its way.</Alert> : null}

        {step === "email" ? (
          <form action="/api/auth/forgot-password/send-code" method="POST" className="gx-form">
            <div className="gx-field">
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required autoComplete="email" placeholder="name@example.com" dir="ltr" className="gx-input" />
            </div>
            <Button type="submit" className="gx-btn-block">Send the verification code</Button>
          </form>
        ) : null}

        {step === "verify" ? (
          <form action="/api/auth/forgot-password/verify-email" method="POST" className="gx-form">
            <input type="hidden" name="email" value={p.email || ""} />
            <div className="gx-field">
              <label htmlFor="code">Email code</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" dir="ltr" className="gx-input" />
            </div>
            <Button type="submit" className="gx-btn-block">Confirm email</Button>
          </form>
        ) : null}

        {step === "new" ? <ForgotPasswordNewForm /> : null}

        <Link href="/login" prefetch={false} className="gx-auth-back">Back to sign in</Link>
      </section>
    </main>
  );
}
