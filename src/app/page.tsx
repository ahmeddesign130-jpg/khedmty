import Link from "next/link";
import { TransferDemo } from "@/components/transfer-demo";

const methods = [
  { name: "فودافون كاش", short: "VC", color: "bg-red-50 text-red-600", hint: "محفظة إلكترونية" },
  { name: "اتصالات كاش", short: "e&", color: "bg-emerald-50 text-emerald-700", hint: "محفظة إلكترونية" },
  { name: "أورنج كاش", short: "OC", color: "bg-orange-50 text-orange-700", hint: "محفظة إلكترونية" },
  { name: "WE Pay", short: "WE", color: "bg-violet-50 text-violet-700", hint: "محفظة إلكترونية" },
  { name: "إنستا باي", short: "IP", color: "bg-blue-50 text-blue-700", hint: "تحويل بنكي فوري" },
];

export default function HomePage() {
  return (
    <main dir="rtl" className="khedmty-home min-h-screen bg-[#f4f6fa] pt-24 text-[#17243d]">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur">
        <nav className="mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-2xl font-extrabold text-[#14213d]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-lg text-white">خ</span> خِدمتي</Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">دخول</Link>
            <Link href="/register" className="rounded-xl bg-orange-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-600">حساب جديد</Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-[#101e38] text-white">
        <div className="pointer-events-none absolute -left-28 top-0 h-80 w-80 rounded-full bg-orange-500/20 blur-3xl"/>
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl"/>
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:py-20 lg:grid-cols-[1fr_.9fr] lg:px-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-orange-200"><span className="h-2 w-2 rounded-full bg-emerald-400"/> منصة وساطة بخطوات واضحة</div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.45] sm:text-5xl">حوّل فلوسك من خلال <span className="text-orange-400">وسيط مناسب</span> وباتفاق واضح.</h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">اختار وسيلة الدفع والمبلغ، راجع تفاصيل العمولة قبل الموافقة، وتابع حالة طلبك من مكان واحد.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex min-h-14 items-center justify-center rounded-2xl bg-orange-500 px-7 font-extrabold text-white shadow-xl shadow-orange-950/30 hover:bg-orange-600">ابدأ دلوقتي <span className="mr-3 text-xl">←</span></Link>
              <Link href="/login" className="inline-flex min-h-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-6 font-bold text-white hover:bg-white/15">تسجيل الدخول</Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3"><span className="block text-xl">🔎</span><b className="mt-2 block text-sm">اختيار واضح</b><small className="mt-1 block text-xs text-slate-400">حدد طلبك</small></div>
              <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3"><span className="block text-xl">🧾</span><b className="mt-2 block text-sm">عمولة معلنة</b><small className="mt-1 block text-xs text-slate-400">قبل الموافقة</small></div>
              <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3"><span className="block text-xl">📍</span><b className="mt-2 block text-sm">متابعة الطلب</b><small className="mt-1 block text-xs text-slate-400">خطوة بخطوة</small></div>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl"><TransferDemo/></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><p className="text-sm font-extrabold text-orange-600">طرق الدفع</p><h2 className="mt-2 text-2xl font-extrabold text-[#14213d] sm:text-3xl">وسائل التحويل المعروفة</h2></div>
          <p className="max-w-lg text-sm leading-7 text-slate-500">استعرض وسائل الدفع التي تستهدف المنصة دعمها. الإتاحة الفعلية تتطلب تفعيل التكاملات والموافقات اللازمة.</p>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {methods.map((m)=><article key={m.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-base font-black ${m.color}`}>{m.short}</span><h3 className="mt-4 font-extrabold text-[#14213d]">{m.name}</h3><p className="mt-1 text-xs text-slate-500">{m.hint}</p></article>)}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-5 py-14">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl"><p className="text-sm font-extrabold text-orange-600">طريقة الاستخدام</p><h2 className="mt-2 text-2xl font-extrabold text-[#14213d] sm:text-3xl">من أول الطلب لحد المتابعة</h2></div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[["01","حدد تفاصيلك","اختار مبلغ العملية ووسيلة الدفع المطلوبة."],["02","راجع العرض","شوف العمولة والتفاصيل ووافق قبل إنشاء الطلب."],["03","تابع الحالة","تابع تحديثات الطلب وتواصل من خلال القنوات المتاحة."]].map(([n,t,d])=><article key={n} className="rounded-3xl border border-slate-200 bg-[#f8f9fc] p-6"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 font-black text-orange-700">{n}</span><h3 className="mt-5 text-lg font-extrabold text-[#14213d]">{t}</h3><p className="mt-2 text-sm leading-7 text-slate-500">{d}</p></article>)}
          </div>
        </div>
      </section>

      <section className="px-5 py-14"><div className="mx-auto max-w-6xl overflow-hidden rounded-[30px] bg-[#14213d] px-6 py-10 text-center text-white sm:px-12"><p className="text-sm font-bold text-orange-300">خِدمتي</p><h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">جاهز تبدأ؟</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-300">أنشئ حسابك وابدأ في استكشاف تجربة الوساطة ومتابعة الطلبات.</p><Link href="/register" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-7 font-extrabold text-white hover:bg-orange-600">إنشاء حساب</Link></div></section>
      <footer className="border-t border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500"><b className="text-[#14213d]">خِدمتي — وسيطك بخطوات أوضح</b><div className="mt-4 flex justify-center gap-6"><Link href="/terms">الشروط والأحكام</Link><Link href="/pricing">الأسعار والرسوم</Link></div><p className="mt-4 text-xs">© 2026 — جميع الحقوق محفوظة.</p><p className="mt-2 text-[10px]">AHMED ZAKRAIA ALI</p></footer>
    </main>
  );
}
