import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { Alert, Button } from "@/components/ui/primitives";
import { TERMS_VERSION } from "@/lib/terms";

export const metadata = { title: "New account | Togarya", description: "Create a Togarya account to order from stores or open your own." };

const errors: Record<string, string> = {
  name: "Enter your name as you want it to appear.",
  email: "Enter a valid email address.",
  password: "The password must be at least 8 characters.",
  terms: "Accept the terms and conditions before creating an account.",
  taken: "This email already has an account. Sign in instead of creating a new one.",
  too_many: "Too many attempts in a short time. Wait a moment and try again.",
  server: "Something went wrong creating the account. Try again in a moment.",
};

/**
 * A customer's own account. The merchant door is a separate journey at
 * /open-store, because a shop needs a subscription and a review, and a shopper
 * needs neither.
 */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <main dir="ltr" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>New account</h1>
        <p className="gx-auth-sub">A buying account: track your orders, save your address and follow your delivery.</p>

        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}

        <form action="/api/auth/register" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" type="text" autoComplete="name" required placeholder="Your name" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="password">Password</label>
            <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="At least 8 characters" className="gx-input" />
          </div>
          <label className="gx-check">
            <input type="checkbox" name="terms" required />
            <span>
              I accept <Link href="/terms" prefetch={false} className="gx-link">Terms and conditions</Link> (version {TERMS_VERSION}).
            </span>
          </label>
          <Button type="submit" className="gx-btn-block">Create account</Button>
        </form>

        <p className="gx-auth-foot">
          Run a store and want to sell?{" "}
          <Link href="/open-store" prefetch={false} className="gx-link">Open your store</Link>
        </p>
        <p className="gx-auth-foot">
          Already have an account?{" "}
          <Link href="/login" prefetch={false} className="gx-link">Sign in here</Link>
        </p>
        <Link href="/" className="gx-auth-back">Back to home</Link>
      </section>
    </main>
  );
}
