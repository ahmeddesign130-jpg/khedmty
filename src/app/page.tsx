import Link from "next/link";
import { TransferDemo } from "@/components/transfer-demo";

const methods = [
  { name: "إنستا باي", short: "IP", tone: "bg-blue-50 text-blue-700", detail: "تحويل بنكي فوري" },
  { name: "فودافون كاش", short: "VF", tone: "bg-red-50 text-red-700", detail: "محفظة إلكترونية" },
  { name: "اتصالات كاش", short: "e&", tone: "bg-emerald-50 text-emerald-700", detail: "محفظة إلكترونية" },
  { name: "أورنج كاش", short: "OC", tone: "bg-orange-50 text-orange-700", detail: "محفظة إلكترونية" },
  { name: "WE Pay", short: "WE", tone: "bg-violet-50 text-violet-700", detail: "محفظة إلكترونية" },
];

const steps = [
  { number: "01", title: "أنشئ طلبك", body: "حدد المبلغ وطريقة التحويل المطلوبة، واكتب تفاصيل العملية بوضوح." },
  { number: "02", title: "راجع التفاصيل", body: "راجع الرسوم والبيانات المعروضة قبل تأكيد الطلب." },
  { number: "03", title: "تابع التحديثات", body: "تابع حالة الطلب والإشعارات من حسابك حتى اكتمال المراجعة." },
];

export default function HomePage() {
  return (
    <main dir="rtl" className="khedmty-home min-h-screen bg-[#f5f7fb] pt-[68px] text-[#14233f]">
      <header className="khedmty-public-header fixed inset-x-0 top-0 z-40 bg-white">
        <nav aria-label="التنقل الرئيسي" className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between px-3 pr-[64px] sm:px-6 sm:pr-[72px]">
          <Link href="/" aria-label="خِدمتي - الرئيسية" className="khedmty-header-brand flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#f47721] text-xl font-extrabold text-white">خ</span>
            <span className="flex flex-col leading-tight"><strong className="text-[17px] font-extrabold tracking-tight text-[#14213d]">خِدمتي</strong><small className="mt-1 text-[9px] font-medium text-slate-500">وسيطك بخطوات أوضح</small></span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl px-3 text-[13px] font-bold text-[#243550] transition hover:bg-slate-50">دخول</Link>
            <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f47721] px-3.5 text-[13px] font-bold text-white transition hover:bg-[#df6415]">حساب جديد</Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-white">
        <div className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full bg-orange-100/70 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 px-5 py-10 sm:py-14 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700"><span className="h-2 w-2 rounded-full bg-orange-500" /> منصة لتنظيم الوساطة المالية</span>
            <h1 className="mt-5 text-3xl font-bold leading-[1.45] tracking-tight text-[#14213d] sm:text-4xl lg:text-[2.8rem]">خلّي تفاصيل التحويل <span className="text-[#f47721]">واضحة من البداية.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-8 text-slate-600 sm:text-base">خِدمتي تساعدك على تنظيم طلبات الوساطة، ومراجعة بيانات العملية والرسوم، ومتابعة حالة الطلب من حساب واحد.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#f47721] px-6 text-sm font-bold text-white shadow-[0_9px_22px_rgba(244,119,33,.2)] transition hover:-translate-y-0.5 hover:bg-[#df6415]">ابدأ بإنشاء حساب <span aria-hidden="true" className="text-lg">←</span></Link>
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-[#243550] transition hover:border-orange-200 hover:bg-orange-50">تسجيل الدخول</Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-200 bg-white p-3"><span className="text-lg">🧾</span><b className="mt-2 block text-xs font-bold text-[#14213d]">تفاصيل مسجلة</b><small className="mt-1 block text-[10px] leading-5 text-slate-500">بيانات الطلب في مكان واحد</small></div>
              <div className="rounded-xl border border-slate-200 bg-white p-3"><span className="text-lg">٪</span><b className="mt-2 block text-xs font-bold text-[#14213d]">رسوم واضحة</b><small className="mt-1 block text-[10px] leading-5 text-slate-500">راجع المعروض قبل التأكيد</small></div>
              <div className="rounded-xl border border-slate-200 bg-white p-3"><span className="text-lg">◷</span><b className="mt-2 block text-xs font-bold text-[#14213d]">متابعة الحالة</b><small className="mt-1 block text-[10px] leading-5 text-slate-500">اعرف آخر تحديث لطلبك</small></div>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl"><TransferDemo /></div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold text-orange-600">وسائل التحويل</p><h2 className="mt-2 text-xl font-bold text-[#14213d] sm:text-2xl">طرق دفع مألوفة</h2></div>
          <p className="max-w-lg text-sm leading-7 text-slate-500">تظهر هنا الوسائل المستهدف دعمها. توافر كل وسيلة فعليًا مرتبط بتفعيلها والتحقق من بياناتها داخل المنصة.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {methods.map((method) => (
            <article key={method.name} className="rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_14px_30px_rgba(20,33,61,.07)]">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold ${method.tone}`}>{method.short}</span>
              <h3 className="mt-3 text-sm font-bold text-[#14213d]">{method.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{method.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-5 py-12 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl"><p className="text-xs font-bold text-orange-600">خطوات بسيطة</p><h2 className="mt-2 text-xl font-bold text-[#14213d] sm:text-2xl">كل مرحلة مفهومة</h2><p className="mt-3 text-sm leading-7 text-slate-500">واجهة منظمة تساعدك تعرف المطلوب منك وإيه اللي حصل في طلبك.</p></div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="rounded-2xl border border-slate-200 bg-[#f8f9fc] p-5 transition hover:-translate-y-1 hover:border-orange-200">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-sm font-extrabold text-orange-700">{step.number}</span>
                <h3 className="mt-4 text-base font-bold text-[#14213d]">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-12 lg:py-16">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#14213d] px-6 py-9 text-center text-white sm:px-12 sm:py-12">
          <p className="text-xs font-bold text-orange-300">خِدمتي</p>
          <h2 className="mt-3 text-xl font-bold sm:text-2xl">ابدأ بتنظيم طلبك</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-200">أنشئ حسابك وراجع تفاصيل الخدمة المتاحة قبل تنفيذ أي خطوة مالية.</p>
          <Link href="/register" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-bold text-white transition hover:bg-orange-600">إنشاء حساب</Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-xs text-slate-500">
        <b className="text-sm font-bold text-[#14213d]">خِدمتي — وسيطك بخطوات أوضح</b>
        <div className="mt-3 flex justify-center gap-5"><Link href="/terms">الشروط والأحكام</Link><Link href="/pricing">الأسعار والرسوم</Link></div>
        <p className="mt-3">© 2026 — جميع الحقوق محفوظة.</p><p className="mt-1 text-[10px]">AHMED ZAKRAIA ALI</p>
      </footer>
    </main>
  );
}
