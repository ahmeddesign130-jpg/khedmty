import Link from "next/link";
import { ForgotPasswordNewForm } from "@/components/forgot-password-new-form";
import { Alert, Button } from "@/components/ui/primitives";

type Params = { step?: string; email?: string; error?: string; sent?: string };

const errors: Record<string, string> = {
  email: "اكتب بريدًا إلكترونيًا صحيحًا.",
  send: "تعذر إرسال الرسالة. راجع إعدادات البريد وحاول مرة أخرى.",
  wait: "انتظر دقيقة قبل طلب كود جديد.",
  code: "اكتب كودًا مكوّنًا من 6 أرقام.",
  expired: "الكود انتهت صلاحيته. ابدأ طلب كود جديد.",
  locked: "تم إيقاف المحاولات بعد 5 محاولات خاطئة.",
  wrong: "الكود غير صحيح. حاول مرة أخرى.",
  phone: "اكتب رقم الموبايل المصري المسجل في حسابك.",
  mismatch: "رقم الهاتف غير مطابق للرقم المسجل في الحساب.",
  restart: "انتهت صلاحية التحقق. ابدأ من جديد.",
  password: "كلمة المرور لا تحقق الشروط أو أن التأكيد غير مطابق.",
  server: "حدث خطأ. حاول مرة أخرى.",
};

const STEPS = [
  { key: "email", label: "البريد" },
  { key: "verify", label: "الكود" },
  { key: "phone", label: "الهاتف" },
  { key: "new", label: "كلمة المرور" },
];

/**
 * Recovering an account, in four steps, on the same card and the same controls
 * as signing in: this screen used to be built from a second, older set of styles,
 * so it looked like a different product.
 */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const step = p.step || "email";

  return (
    <main dir="rtl" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>استعادة كلمة المرور</h1>
        <p className="gx-auth-sub">هنأكد ملكيتك للحساب على مراحل قبل تغيير كلمة المرور.</p>

        <div className="gx-auth-steps">
          {STEPS.map((item) => (
            <span key={item.key} className={step === item.key ? "is-current" : undefined}>
              {item.label}
            </span>
          ))}
        </div>

        {p.error ? <Alert tone="error">{errors[p.error] || errors.server}</Alert> : null}
        {p.sent === "1" ? <Alert tone="ok">لو البريد مسجل ومؤكد، هتوصلك رسالة فيها كود التحقق.</Alert> : null}

        {step === "email" ? (
          <form action="/api/auth/forgot-password/send-code" method="POST" className="gx-form">
            <div className="gx-field">
              <label htmlFor="email">البريد الإلكتروني</label>
              <input id="email" name="email" type="email" required autoComplete="email" placeholder="name@example.com" dir="ltr" className="gx-input" />
            </div>
            <Button type="submit" className="gx-btn-block">إرسال كود التحقق</Button>
          </form>
        ) : null}

        {step === "verify" ? (
          <form action="/api/auth/forgot-password/verify-email" method="POST" className="gx-form">
            <input type="hidden" name="email" value={p.email || ""} />
            <div className="gx-field">
              <label htmlFor="code">كود البريد الإلكتروني</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" dir="ltr" className="gx-input" />
            </div>
            <Button type="submit" className="gx-btn-block">تأكيد البريد</Button>
          </form>
        ) : null}

        {step === "phone" ? (
          <form action="/api/auth/forgot-password/verify-phone" method="POST" className="gx-form">
            <div className="gx-field">
              <label htmlFor="phone">رقم الهاتف المسجل في حسابك</label>
              <input id="phone" name="phone" type="tel" inputMode="numeric" pattern="01[0125][0-9]{8}" maxLength={11} required placeholder="01xxxxxxxxx" dir="ltr" className="gx-input" />
              <span className="gx-field-hint">هنطابق الرقم مع بيانات الحساب فقط، من غير إرسال SMS.</span>
            </div>
            <Button type="submit" className="gx-btn-block">تأكيد رقم الهاتف</Button>
          </form>
        ) : null}

        {step === "new" ? <ForgotPasswordNewForm /> : null}

        <Link href="/login" prefetch={false} className="gx-auth-back">العودة لتسجيل الدخول</Link>
      </section>
    </main>
  );
}
