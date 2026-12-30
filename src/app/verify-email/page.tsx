import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Alert, Button } from "@/components/ui/primitives";

const errors: Record<string, string> = {
  required: "Confirm your email with the code before signing in.",
  invalid: "Enter the email and the 6-digit code.",
  expired: "The code has expired. Ask for a new one.",
  locked: "Attempts paused after 5 wrong tries. Ask for a new code.",
  wrong: "The code is incorrect. Check the message and try again.",
  wait: "Wait a minute before asking for a new code.",
  send: "Could not send a new code. Try again.",
  server: "Something went wrong confirming the email. Try again.",
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; error?: string; sent?: string }> }) {
  const params = await searchParams;
  const email = (params.email || "").trim().toLowerCase();
  // This screen only makes sense for somebody who just signed up or was told to
  // verify. A visitor who opens it with no account behind it was being shown "we
  // sent you a code" over an empty box, so they are sent to sign in instead.
  if (!email && !params.error) redirect("/login");
  const account = email ? await prisma.user.findUnique({ where: { email }, select: { role: true } }).catch(() => null) : null;
  const isProvider = account?.role === "PROVIDER";
  return (
    <main dir="ltr" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        {isProvider ? (
          <div className="gx-auth-steps">
            <span>Create account</span>
            <span className="is-current">Email code</span>
            <span>Your details</span>
            <span>Team decision</span>
          </div>
        ) : null}
        <h1>Confirm your email</h1>
        <p className="gx-auth-sub">
          {isProvider
            ? "Confirm your email, then you go straight on to complete the seller details."
            : "We sent a 6-digit code to your email. It is valid for two minutes."}
        </p>

        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}
        {params.sent === "1" ? <Alert tone="ok">A new code was sent to your email.</Alert> : null}

        <form action="/api/auth/verify-email" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required defaultValue={email} dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="code">Verification code</label>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="000000" dir="ltr" className="gx-input" />
          </div>
          <Button type="submit" className="gx-btn-block">
            {isProvider ? "Confirm the code and continue" : "Confirm email"}
          </Button>
        </form>

        <form action="/api/auth/resend-otp" method="POST">
          <input type="hidden" name="email" value={email} />
          <Button type="submit" variant="secondary" className="gx-btn-block">Resend the code</Button>
        </form>

        <Link href="/register" prefetch={false} className="gx-auth-back">Back to creating the account</Link>
      </section>
    </main>
  );
}
