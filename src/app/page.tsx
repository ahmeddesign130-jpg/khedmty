import Link from "next/link";
import { TransferDemo } from "@/components/transfer-demo";

const methods = [
  { name: "فودافون كاش", short: "VC", color: "bg-red-50 text-red-700", hint: "محفظة إلكترونية" },
  { name: "اتصالات كاش", short: "e&", color: "bg-emerald-50 text-emerald-700", hint: "محفظة إلكترونية" },
  { name: "أورنج كاش", short: "OC", color: "bg-orange-50 text-orange-700", hint: "محفظة إلكترونية" },
  { name: "WE Pay", short: "WE", color: "bg-violet-50 text-violet-700", hint: "محفظة إلكترونية" },
  { name: "إنستا باي", short: "IP", color: "bg-blue-50 text-blue-700", hint: "تحويل بنكي فوري" },
];

export default function HomePage() {
  return (
    <main dir="rtl" className="khedmty-home min-h-screen bg-[#f4f6fa] pt-[68px] text-[#17243d]">
      <header className="khedmty-public-header fixed inset-x-0 top-0 z-40 bg-white">
        <nav aria-label="التنقل الرئيسي" className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between px-3 pr-[64px] sm:px-6 sm:pr-[72px]">
          <Link href="/" aria-label="خِدمتي - الرئيسية" className="khedmty-header-brand flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#f47721] text-xl font-extrabold text-white shadow-[0_4px_10px_rgba(244,119,33,.2)]">خ</span>
            <span className="flex flex-col leading-tight"><strong className="text-[17px] font-extrabold tracking-tight text-[#14213d]">خِدمتي</strong><small className="mt-1 text-[9px] font-medium text-slate-500">وسيطك بخطوات أوضح</small></span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl px-3 text-[13px] font-bold text-[#243550] transition hover:bg-slate-50">دخول</Link>
            <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f47721] px-3.5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#df6415]">حساب جديد</Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-[#14213d] text-white">
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:py-14 lg:grid-cols-[1fr_.9fr] lg:px-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#40516e] bg-[#263957] px-3 py-1.5 text-xs font-semibold text-orange-200"><span className="h-2 w-2 rounded-full bg-emerald-400"/> منصة وساطة بخطوات واضحة</div>
            <h1 className="mt-5 text-3xl font-bold leading-[1.5] sm:text-4xl">حوّل فلوسك من خلال <span className="text-orange-400">وسيط مناسب</span> وباتفاق واضح.</h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200">اختار وسيلة الدفع والمبلغ، راجع تفاصيل العمولة قبل الموافقة، وتابع حالة طلبك من مكان واحد.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-semibold text-white hover:bg-orange-600">ابدأ دلوقتي <span className="mr-3 text-lg">←</span></Link>
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#53627a] bg-[#263957] px-5 text-sm font-medium text-white hover:bg-[#304566]">تسجيل الدخول</Link>
            </div>
            <div className="mt-7 grid max-w-lg grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#40516e] bg-[#263957] p-3"><span className="block text-lg">🔎</span><b className="mt-1.5 block text-xs font-semibold">اختيار واضح</b><small className="mt-1 block text-[11px] text-slate-300">حدد طلبك</small></div>
              <div className="rounded-xl border border-[#40516e] bg-[#263957] p-3"><span className="block text-lg">🧾</span><b className="mt-1.5 block text-xs font-semibold">عمولة معلنة</b><small className="mt-1 block text-[11px] text-slate-300">قبل الموافقة</small></div>
              <div className="rounded-xl border border-[#40516e] bg-[#263957] p-3"><span className="block text-lg">📍</span><b className="mt-1.5 block text-xs font-semibold">متابعة الطلب</b><small className="mt-1 block text-[11px] text-slate-300">خطوة بخطوة</small></div>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl"><TransferDemo/></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><p className="text-xs font-semibold text-orange-600">طرق الدفع</p><h2 className="mt-2 text-xl font-bold text-[#14213d] sm:text-2xl">وسائل التحويل المعروفة</h2></div>
          <p className="max-w-lg text-sm leading-7 text-slate-600">استعرض وسائل الدفع التي تستهدف المنصة دعمها. الإتاحة الفعلية تتطلب تفعيل التكاملات والموافقات اللازمة.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {methods.map((m)=><article key={m.name} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><span className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold ${m.color}`}>{m.short}</span><h3 className="mt-3 text-sm font-semibold text-[#14213d]">{m.name}</h3><p className="mt-1 text-xs text-slate-600">{m.hint}</p></article>)}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-5 py-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl"><p className="text-xs font-semibold text-orange-600">طريقة الاستخدام</p><h2 className="mt-2 text-xl font-bold text-[#14213d] sm:text-2xl">من أول الطلب لحد المتابعة</h2></div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[[ "01","حدد تفاصيلك","اختار مبلغ العملية ووسيلة الدفع المطلوبة."],[ "02","راجع العرض","شوف العمولة والتفاصيل ووافق قبل إنشاء الطلب."],[ "03","تابع الحالة","تابع تحديثات الطلب وتواصل من خلال القنوات المتاحة."]].map(([n,t,d])=><article key={n} className="rounded-2xl border border-slate-200 bg-[#f7f8fb] p-5"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-sm font-bold text-orange-700">{n}</span><h3 className="mt-4 text-base font-semibold text-[#14213d]">{t}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{d}</p></article>)}
          </div>
        </div>
      </section>

      <section className="px-5 py-12"><div className="mx-auto max-w-6xl rounded-3xl bg-[#14213d] px-6 py-9 text-center text-white sm:px-12"><p className="text-xs font-semibold text-orange-300">خِدمتي</p><h2 className="mt-3 text-xl font-bold sm:text-2xl">جاهز تبدأ؟</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-200">أنشئ حسابك وابدأ في استكشاف تجربة الوساطة ومتابعة الطلبات.</p><Link href="/register" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-semibold text-white hover:bg-orange-600">إنشاء حساب</Link></div></section>
      <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-xs text-slate-600"><b className="text-sm font-semibold text-[#14213d]">خِدمتي — وسيطك بخطوات أوضح</b><div className="mt-3 flex justify-center gap-5"><Link href="/terms">الشروط والأحكام</Link><Link href="/pricing">الأسعار والرسوم</Link></div><p className="mt-3">© 2026 — جميع الحقوق محفوظة.</p><p className="mt-1 text-[10px]">AHMED ZAKRAIA ALI</p></footer>
    </main>
  );
}
