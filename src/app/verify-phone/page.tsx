import Link from "next/link";
import { prisma } from "@/lib/prisma";

const errors: Record<string, string> = {
  invalid: "Enter the email and the 6-digit WhatsApp code.",
  wrong: "The code is wrong or has expired. Ask for a new one.",
  wait: "Wait a minute before asking for a new WhatsApp code.",
  send: "Could not send the WhatsApp code. Check the service settings and try again.",
  server: "Something went wrong confirming the phone number. Try again.",
};

export default async function VerifyPhonePage({ searchParams }: {
  searchParams: Promise<{ email?: string; error?: string; sent?: string }>
}) {
  const params = await searchParams;
  const email = (params.email || "").trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({
    where: { email },
    select: { profile: { select: { phone: true, phoneVerifiedAt: true } }, emailVerifiedAt: true },
  }).catch(() => null) : null;
  if (!user || user.emailVerifiedAt || !user.profile?.phone) {
    return <main dir="ltr" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable w-full max-w-md rounded-[26px] p-7 text-center">
        <h1 className="text-2xl font-bold">Could not open the verification</h1>
        <p className="mt-3 text-sm leading-7">Start the account again, or sign in if you already have one.</p>
        <Link href="/register" className="mt-5 inline-block font-semibold text-orange-600">Back to sign-up</Link>
      </section>
    </main>;
  }
  if (user.profile.phoneVerifiedAt) {
    return <main dir="ltr" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable w-full max-w-md rounded-[26px] p-7 text-center">
        <h1 className="text-2xl font-bold">Phone number confirmed</h1>
        <p className="mt-3 text-sm leading-7">Continue with the next step and confirm your email.</p>
        <Link href={`/verify-email?email=${encodeURIComponent(email)}`} className="mt-5 inline-block font-semibold text-orange-600">Go to email confirmation</Link>
      </section>
    </main>;
  }
  const masked = user.profile.phone.replace(/^(01\d)\d{5}(\d{3})$/, "$1•••••$2");
  return (
    <main dir="ltr" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable glass-surface w-full max-w-md rounded-[26px] p-7 md:p-9">
        <div className="mb-5 grid grid-cols-4 gap-2 text-center text-[11px] font-bold sm:text-xs">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">1<br/>Create account</div>
          <div className="rounded-xl bg-orange-100 p-2 text-orange-800">2<br/>WhatsApp code</div>
          <div className="rounded-xl bg-slate-200 p-2 text-slate-500">3<br/>Email code</div>
          <div className="rounded-xl bg-slate-200 p-2 text-slate-500">4<br/>Finish the account</div>
        </div>
        <h1 className="text-center text-2xl font-bold">Confirm the mobile number</h1>
        <p className="mt-3 text-center text-sm leading-7 text-slate-600">We sent a 6-digit code on WhatsApp to <span dir="ltr" className="font-semibold">{masked}</span>. Enter the code here to finish signing up.</p>
        {params.error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{errors[params.error] || errors.server}</p>}
        {params.sent === "1" && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700">A new WhatsApp code was requested.</p>}
        <form action="/api/auth/verify-phone" method="POST" className="mt-6 space-y-4">
          <input type="hidden" name="email" value={email}/>
          <div>
            <label htmlFor="code" className="mb-2 block text-sm font-semibold text-slate-700">WhatsApp code</label>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="000000" dir="ltr" className="w-full px-4 py-4 text-center text-2xl font-bold tracking-[0.4em]"/>
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 px-5 py-3.5 text-base font-bold text-white">Confirm phone number</button>
        </form>
        <form action="/api/auth/resend-phone-otp" method="POST" className="mt-3">
          <input type="hidden" name="email" value={email}/>
          <button type="submit" className="w-full rounded-xl border border-orange-300 px-5 py-3 text-sm font-semibold text-orange-700">Resend the WhatsApp code</button>
        </form>
        <Link href="/register" className="mt-5 block text-center text-sm font-semibold text-slate-600">Back to sign-up</Link>
      </section>
    </main>
  );
}
