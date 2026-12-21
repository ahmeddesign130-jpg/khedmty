import Link from "next/link";
import { TERMS_VERSION } from "@/lib/terms";

export const metadata = {
  title: "الشروط والأحكام | تجاري",
  description: "ما تجمعه تجاري، وماذا يوافق عليه التاجر والعميل والمندوب.",
};

/**
 * The terms, in plain Arabic rather than legal boilerplate.
 *
 * They are written to be read by the person signing up, and they say the
 * uncomfortable parts out loud: an ID document can be shown to a complainant if
 * the owner upholds a complaint, and that decision cannot be taken back.
 */
export default function TermsPage() {
  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 820, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>الشروط والأحكام</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-4)" }}>
            النسخة {TERMS_VERSION}. مكتوبة بلغة واضحة عشان تعرف بالظبط إيه اللي بيحصل ببياناتك.
          </p>

          <section style={{ display: "grid", gap: "var(--s-3)" }}>
            <h2 style={{ fontWeight: 800 }}>١. إيه اللي بنجمعه</h2>
            <p>
              من التاجر: اسم المتجر، النشاط، العنوان، رقم الموبايل، البريد الإلكتروني، اللوجو، وصورتي البطاقة (الوش والضهر).
              من العميل والمندوب: الاسم، رقم الموبايل، والبريد، وبيانات الطلبات والشكاوى.
            </p>

            <h2 style={{ fontWeight: 800 }}>٢. بطاقة التاجر</h2>
            <p>
              صورة البطاقة بتترفع للمراجعة فقط. مش بتظهر في صفحة المتجر، ولا للعملاء، ولا في أي صفحة عامة.
              اللي بيشوفها هو مالك المنصة فقط، وكل مرة حد يفتحها بيتسجل في سجل العمليات: مين فتحها وامتى.
            </p>

            <h2 style={{ fontWeight: 800 }}>٣. إمتى ممكن تظهر البطاقة لحد تاني</h2>
            <p>
              لو حد قدّم شكوى إن صاحب المتجر نصب عليه، الإدارة بتقرأ الشكوى والأدلة. لو الإدارة أيّدت الشكوى،
              ممكن تقرر إظهار صور البطاقة لمقدّم الشكوى داخل الموقع فقط. القرار ده مش تلقائي، وبيمشي بموافقة صريحة،
              وبيتسجل: مين وافق، وامتى، وأنهي شكوى، وأنهي صور. مقدّم الشكوى بيشوف الصور جوّه الموقع وبيتسجل وقت الفتح،
              ومش بياخد لينك تحميل عام. القرار ده لا يمكن التراجع عنه بعد ما حد يشوف الصور، فبنتعامل معاه على الأساس ده.
            </p>

            <h2 style={{ fontWeight: 800 }}>٤. اللي التاجر بيوافق عليه</h2>
            <p>
              إن بياناته صحيحة، وإنه مسؤول عن المتجر وعن المنتجات والأسعار اللي بيعلنها، وإن الاشتراك بيتدفع بتحويل
              وبيتراجع يدويًا، وإن المتجر مش بيظهر للعملاء قبل اعتماد الإيصال.
            </p>

            <h2 style={{ fontWeight: 800 }}>٥. اللي العميل والمندوب بيوافقوا عليه</h2>
            <p>
              إن الشكوى لازم تكون حقيقية وبأدلة، وإن تقديم شكوى كاذبة ممكن يقفل الحساب، وإن بياناتهم بتُستخدم
              للتواصل وحل الشكوى فقط، وإن بيانات المتجر الرسمية مش حق مكتسب: الإدارة هي اللي بتقرر.
            </p>

            <h2 style={{ fontWeight: 800 }}>٦. الاحتفاظ والحذف</h2>
            <p>
              لو الحساب أو المتجر اتحذف، صور البطاقة بتتحذف معاهم. سجل العمليات بيفضل لأنه سجل، وبيسجل الإجراءات
              مش بياناتك الشخصية.
            </p>

            <h2 style={{ fontWeight: 800 }}>٧. ملاحظة</h2>
            <p>
              الصفحة دي مكتوبة بلغة مفهومة ومش مراجعة من محامي. قبل ما تاجر يبدأ يشتغل فعليًا، لازم حد قانوني يراجعها.
            </p>
          </section>

          <p style={{ marginTop: "var(--s-5)" }}><Link href="/open-store" className="gx-link">العودة لتسجيل المتجر</Link></p>
        </div>
      </div>
    </main>
  );
}
