import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { PasskeyLoginButton } from "@/components/passkey-login-button";
import { Alert, Button } from "@/components/ui/primitives";

export const metadata = { title: "Sign in | Togarya", description: "Sign in to track orders, or open a store and start selling." };

const errors: Record<string, string> = {
  missing: "Enter your email and password.",
  too_many: "Too many attempts in a short time. Wait a moment and try again.",
  pos_access: "This account is not linked to a store on Togarya. You can open your store and sign in once it is reviewed.",
  google_pos_access: "This Google account is not linked to a store on Togarya.",
  invalid: "The email or password is incorrect.",
  suspended: "This account is suspended. Contact the Togarya team.",
  banned: "This account is banned from Togarya. Contact the team if you think that is wrong.",
  server: "Something went wrong while signing in. Try again in a moment.",
  google_not_configured: "Google sign-in needs its setup finished first.",
  google_disabled: "This account cannot sign in with Google. Contact the team if it should work.",
  google_failed: "Could not sign in with Google. Try again.",
  google_state: "The Google session expired or the verification details did not arrive. Try again.",
  google_config: "Google settings are incomplete in this trial build.",
  google_token: "Could not confirm the Google sign-in. Check the callback URL settings.",
  google_profile: "We could not read the verified Google account details.",
  google_session: "Google verified the account but the session could not be created.",
  google_denied: "Google sign-in was cancelled.",
  google_account_required: "This email is not registered on Togarya. Sign up with your email first.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; registered?: string; verified?: string; reset?: string; next?: string }>;
}) {
  const params = await searchParams;
  // Where to go after signing in, but only back into this site: a path that
  // starts with a single slash, never a protocol-relative one.
  const requested = params.next || "";
  const next = requested.startsWith("/") && !requested.startsWith("//") ? requested : "";

  return (
    <main dir="ltr" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>Sign in</h1>
        <p className="gx-auth-sub">Sign in to your Togarya account to track your orders, or open your store and start selling.</p>

        {params.verified === "1" ? <Alert tone="ok">Your email is confirmed. You can sign in now.</Alert> : null}
        {params.registered === "1" ? <Alert tone="ok">Account created. Sign in to continue.</Alert> : null}
        {params.reset === "1" ? <Alert tone="ok">Password changed. Sign in with the new password.</Alert> : null}
        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}

        <a href={`/api/auth/google?intent=login${next ? `&next=${encodeURIComponent(next)}` : ""}`} className="gx-google">
          <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          <span>Continue with Google</span>
        </a>

        <PasskeyLoginButton />

        <div className="gx-divider">
          <span>Or with email</span>
        </div>

        <form action="/api/auth/login" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="email">Email</label>
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="password">Password</label>
            <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Enter your password" className="gx-input" />
            <Link href="/forgot-password" prefetch={false} className="gx-link">
              Forgot your password?
            </Link>
          </div>
          <Button type="submit" className="gx-btn-block">
            Sign in
          </Button>
        </form>

        <p className="gx-auth-foot">
          No account yet?{" "}
          <Link href="/register" prefetch={false} className="gx-link">
            Create an account
          </Link>
        </p>
        <p className="gx-auth-foot">
          Run a store and want to sell?{" "}
          <Link href="/open-store" prefetch={false} className="gx-link">
            Start your store
          </Link>
        </p>
        <Link href="/" className="gx-auth-back">
          Back to home
        </Link>
      </section>
    </main>
  );
}
