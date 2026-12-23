import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { PasskeyLoginButton } from "@/components/passkey-login-button";
import { Alert, Button } from "@/components/ui/primitives";

const errors: Record<string, string> = {
  missing: "اكتب البريد الإلكتروني وكلمة المرور.",
  too_many: "محاولات كثيرة في وقت قصير. استنى شوية وجرب تاني.",
  pos_access: "الحساب ده مش مرتبط بمتجر على تجاري. تقدر تفتح متجرك وتدخل بعد ما يتراجع.",
  google_pos_access: "حساب Google ده مش مرتبط بمتجر على تجاري.",
  invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  suspended: "هذا الحساب موقوف. تواصل مع إدارة تجاري.",
  server: "حصل خطأ أثناء تسجيل الدخول. حاول مرة أخرى بعد قليل.",
  google_not_configured: "تسجيل Google يحتاج إكمال إعداداته أولًا.",
  google_disabled: "لا يمكن تسجيل الدخول بهذا الحساب باستخدام Google. تواصل مع الإدارة إذا كان يجب أن يعمل.",
  google_failed: "تعذر تسجيل الدخول باستخدام Google. حاول مرة أخرى.",
  google_state: "انتهت جلسة Google أو لم تصل ملفات التحقق. جرّب مرة أخرى.",
  google_config: "إعدادات Google غير مكتملة في نسخة التجربة.",
  google_token: "تعذر تأكيد الدخول مع Google. راجع إعدادات رابط الرجوع.",
  google_profile: "لم نتمكن من قراءة بيانات حساب Google الموثّق.",
  google_session: "تم التحقق من Google لكن تعذر إنشاء جلسة الدخول.",
  google_denied: "تم إلغاء تسجيل الدخول باستخدام Google.",
  google_account_required: "البريد ده مش مسجل في تجاري. سجّل بالبريد الإلكتروني أولًا.",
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
    <main dir="rtl" className="gx-auth">
      <div className="gx-mesh" aria-hidden="true" />
      <section className="gx-auth-card">
        <h1>تسجيل الدخول</h1>
        <p className="gx-auth-sub">ادخل على حسابك في تجاري: تابع طلباتك، أو ابدأ متجرك وابدأ تبيع.</p>

        {params.verified === "1" ? <Alert tone="ok">تم تأكيد بريدك الإلكتروني. يمكنك الدخول الآن.</Alert> : null}
        {params.registered === "1" ? <Alert tone="ok">تم إنشاء الحساب. سجّل الدخول للمتابعة.</Alert> : null}
        {params.reset === "1" ? <Alert tone="ok">تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.</Alert> : null}
        {params.error ? <Alert tone="error">{errors[params.error] || errors.server}</Alert> : null}

        <a href={`/api/auth/google?intent=login${next ? `&next=${encodeURIComponent(next)}` : ""}`} className="gx-google">
          <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          <span>المتابعة باستخدام Google</span>
        </a>

        <PasskeyLoginButton />

        <div className="gx-divider">
          <span>أو بالبريد الإلكتروني</span>
        </div>

        <form action="/api/auth/login" method="POST" className="gx-form">
          <div className="gx-field">
            <label htmlFor="email">البريد الإلكتروني</label>
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" className="gx-input" />
          </div>
          <div className="gx-field">
            <label htmlFor="password">كلمة المرور</label>
            <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="أدخل كلمة المرور" className="gx-input" />
            <Link href="/forgot-password" prefetch={false} className="gx-link">
              نسيت كلمة المرور؟
            </Link>
          </div>
          <Button type="submit" className="gx-btn-block">
            دخول
          </Button>
        </form>

        <p className="gx-auth-foot">
          لسه معندكش حساب؟{" "}
          <Link href="/register" prefetch={false} className="gx-link">
            اعمل حساب جديد
          </Link>
        </p>
        <p className="gx-auth-foot">
          عندك متجر وعايز تبيع؟{" "}
          <Link href="/open-store" prefetch={false} className="gx-link">
            ابدأ متجرك
          </Link>
        </p>
        <Link href="/" className="gx-auth-back">
          العودة للرئيسية
        </Link>
      </section>
    </main>
  );
}
