import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Alert, Button } from "@/components/ui/primitives";

const errors: Record<string, string> = {
  required: "لازم تأكد بريدك الإلكتروني بالكود قبل تسجيل الدخول.",
  invalid: "اكتب البريد الإلكتروني وكودًا مكوّنًا من 6 أرقام.",
  expired: "الكود انتهت صلاحيته. اطلب كودًا جديدًا.",
  locked: "تم إيقاف المحاولات مؤقتًا بعد 5 محاولات خاطئة. اطلب كودًا جديدًا.",
  wrong: "الكود غير صحيح. راجع الرسالة وحاول مرة أخرى.",
  wait: "انتظر دقيقة قبل طلب كود جديد.",
  send: "تعذر إرسال كود جديد. حاول مرة أخرى.",
  server: "حصل خطأ أثناء تأكيد البريد. حاول مرة أخرى.",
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
    <main dir="rtl" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        {isProvider ? (
          <div className="gx-auth-steps">
            <span>إنشاء الحساب</span>
            <span className="is-current">كود البريد</span>
            <span>بياناتك</span>
            <span>قرار الإدارة</span>
          </div>
        ) : null}
        <h1>تأكيد البريد الإلكتروني</h1>
        <p className="gx-auth-sub">
          {isProvider
            ? "أكد بريدك الإلكتروني، وبعدها هتنتقل تلقائيًا لإكمال بيانات الوسيط."
            : "بعتنالك كود من 6 أرقام على بريدك الإلكتروني. الكود صالح لمدة دقيقتين."}
        </p>

        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}
        {params.sent === "1" ? <Alert tone="ok">تم إرسال كود جديد إلى بريدك.</Alert> : null}

        <form action="/api/auth/verify-email" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="email">البريد الإلكتروني</label>
            <input id="email" name="email" type="email" required defaultValue={email} dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="code">كود التأكيد</label>
            <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="000000" dir="ltr" className="gx-input" />
          </div>
          <Button type="submit" className="gx-btn-block">
            {isProvider ? "تأكيد الكود والانتقال للخطوة التالية" : "تأكيد البريد"}
          </Button>
        </form>

        <form action="/api/auth/resend-otp" method="POST">
          <input type="hidden" name="email" value={email} />
          <Button type="submit" variant="secondary" className="gx-btn-block">إعادة إرسال الكود</Button>
        </form>

        <Link href="/register" prefetch={false} className="gx-auth-back">العودة لإنشاء الحساب</Link>
      </section>
    </main>
  );
}
