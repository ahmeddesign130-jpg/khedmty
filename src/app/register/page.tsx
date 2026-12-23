import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { Alert, Button } from "@/components/ui/primitives";
import { TERMS_VERSION } from "@/lib/terms";

const errors: Record<string, string> = {
  name: "اكتب اسمك كما تحب أن يظهر.",
  email: "اكتب بريدًا إلكترونيًا صحيحًا.",
  password: "كلمة المرور ٨ أحرف على الأقل.",
  terms: "لازم توافق على الشروط والأحكام قبل إنشاء الحساب.",
  taken: "الإيميل ده عليه حساب بالفعل. سجّل الدخول بدلًا من إنشاء حساب جديد.",
  too_many: "محاولات كثيرة في وقت قصير. استنى شوية وجرب تاني.",
  server: "حصل خطأ أثناء إنشاء الحساب. حاول مرة أخرى بعد قليل.",
};

/**
 * A customer's own account. The merchant door is a separate journey at
 * /open-store, because a shop needs a subscription and a review, and a shopper
 * needs neither.
 */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <main dir="rtl" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>حساب جديد</h1>
        <p className="gx-auth-sub">حساب للشراء: تابع طلباتك، واحفظ عنوانك، وتابع توصيلك.</p>

        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}

        <form action="/api/auth/register" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="name">اسمك</label>
            <input id="name" name="name" type="text" autoComplete="name" required placeholder="اسمك" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="email">البريد الإلكتروني</label>
            <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="password">كلمة المرور</label>
            <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="٨ أحرف على الأقل" className="gx-input" />
          </div>
          <label className="gx-check">
            <input type="checkbox" name="terms" required />
            <span>
              أوافق على <Link href="/terms" prefetch={false} className="gx-link">الشروط والأحكام</Link> (نسخة {TERMS_VERSION}).
            </span>
          </label>
          <Button type="submit" className="gx-btn-block">إنشاء الحساب</Button>
        </form>

        <p className="gx-auth-foot">
          عندك متجر وعايز تبيع؟{" "}
          <Link href="/open-store" prefetch={false} className="gx-link">افتح متجرك</Link>
        </p>
        <p className="gx-auth-foot">
          عندك حساب بالفعل؟{" "}
          <Link href="/login" prefetch={false} className="gx-link">ادخل من هنا</Link>
        </p>
        <Link href="/" className="gx-auth-back">العودة للرئيسية</Link>
      </section>
    </main>
  );
}
