import Link from "next/link";
import { prisma } from "@/lib/prisma";

const errors: Record<string, string> = {
  invalid: "اكتب البريد الإلكتروني وكود واتساب المكوّن من 6 أرقام.",
  wrong: "الكود غير صحيح أو انتهت صلاحيته. اطلب كودًا جديدًا.",
  wait: "استنى دقيقة قبل طلب كود واتساب جديد.",
  send: "تعذر إرسال كود واتساب. راجع إعدادات الخدمة وحاول مرة أخرى.",
  server: "حصل خطأ أثناء تأكيد رقم الهاتف. حاول مرة أخرى.",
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
    return <main dir="rtl" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable w-full max-w-md rounded-[26px] p-7 text-center">
        <h1 className="text-2xl font-bold">تعذر فتح التحقق</h1>
        <p className="mt-3 text-sm leading-7">ابدأ إنشاء الحساب من جديد أو سجّل الدخول إذا كان لديك حساب بالفعل.</p>
        <Link href="/register" className="mt-5 inline-block font-semibold text-orange-600">العودة للتسجيل</Link>
      </section>
    </main>;
  }
  if (user.profile.phoneVerifiedAt) {
    return <main dir="rtl" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable w-full max-w-md rounded-[26px] p-7 text-center">
        <h1 className="text-2xl font-bold">تم تأكيد رقم الهاتف</h1>
        <p className="mt-3 text-sm leading-7">كمّل الخطوة التالية بتأكيد بريدك الإلكتروني.</p>
        <Link href={`/verify-email?email=${encodeURIComponent(email)}`} className="mt-5 inline-block font-semibold text-orange-600">الانتقال لتأكيد البريد</Link>
      </section>
    </main>;
  }
  const masked = user.profile.phone.replace(/^(01\\d)\\d{5}(\\d{3})$/, "$1•••••$2");
  return (
    <main dir="rtl" className="auth-v7-page flex min-h-screen items-center justify-center px-5 py-10">
      <section className="auth-v7-card auth-readable glass-surface w-full max-w-md rounded-[26px] p-7 md:p-9">
        <div className="mb-5 grid grid-cols-4 gap-2 text-center text-[11px] font-bold sm:text-xs">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">1<br/>إنشاء الحساب</div>
          <div className="rounded-xl bg-orange-100 p-2 text-orange-800">2<br/>كود واتساب</div>
          <div className="rounded-xl bg-slate-200 p-2 text-slate-500">3<br/>كود البريد</div>
          <div className="rounded-xl bg-slate-200 p-2 text-slate-500">4<br/>إكمال الحساب</div>
        </div>
        <h1 className="text-center text-2xl font-bold">تأكيد رقم الموبايل</h1>
        <p className="mt-3 text-center text-sm leading-7 text-slate-600">بعتنالك كود مكوّن من 6 أرقام على واتساب للرقم <span dir="ltr" className="font-semibold">{masked}</span>. اكتب الكود هنا لإكمال التسجيل.</p>
        {params.error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{errors[params.error] || errors.server}</p>}
        {params.sent === "1" && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700">تم طلب إرسال كود واتساب جديد.</p>}
        <form action="/api/auth/verify-phone" method="POST" className="mt-6 space-y-4">
          <input type="hidden" name="email" value={email}/>
          <div>
            <label htmlFor="code" className="mb-2 block text-sm font-semibold text-slate-700">كود واتساب</label>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="000000" dir="ltr" className="w-full px-4 py-4 text-center text-2xl font-bold tracking-[0.4em]"/>
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 px-5 py-3.5 text-base font-bold text-white">تأكيد رقم الهاتف</button>
        </form>
        <form action="/api/auth/resend-phone-otp" method="POST" className="mt-3">
          <input type="hidden" name="email" value={email}/>
          <button type="submit" className="w-full rounded-xl border border-orange-300 px-5 py-3 text-sm font-semibold text-orange-700">إعادة إرسال كود واتساب</button>
        </form>
        <Link href="/register" className="mt-5 block text-center text-sm font-semibold text-slate-600">العودة للتسجيل</Link>
      </section>
    </main>
  );
}
