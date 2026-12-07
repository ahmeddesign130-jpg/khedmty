import Link from "next/link";
import { TransferDemo } from "@/components/transfer-demo";

const paymentMethods = [
  { name: "Vodafone Cash", short: "VC", color: "bg-red-50 text-red-600", description: "محفظة إلكترونية" },
  { name: "Etisalat Cash", short: "e&", color: "bg-green-50 text-green-700", description: "محفظة إلكترونية" },
  { name: "Orange Cash", short: "OC", color: "bg-orange-50 text-orange-700", description: "محفظة إلكترونية" },
  { name: "WE Pay", short: "WE", color: "bg-purple-50 text-purple-700", description: "محفظة إلكترونية" },
  { name: "InstaPay", short: "IP", color: "bg-blue-50 text-blue-700", description: "تحويل بنكي فوري" },
];

const benefits = [
  { icon: "🛡️", title: "مراجعة وحماية", text: "إثباتات العملية وبياناتها تُرسل إلى المنصة والإدارة المصرح لها فقط." },
  { icon: "🤝", title: "اتفاق واضح", text: "البائع يحدد العمولة، والعميل يراجعها ويوافق عليها قبل بدء العملية." },
  { icon: "🔐", title: "خصوصية الحساب", text: "بيانات الهوية لا تظهر للطرف الآخر، وتُحمى بصلاحيات وصول مناسبة." },
];

export default function HomePage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#f6f7fb] pt-24 text-[#14213d]">
      <header className="absolute inset-x-0 top-3 z-40 px-3">
        <nav className="mx-auto flex w-full max-w-5xl items-center justify-between rounded-2xl border border-white bg-white/95 p-2.5 shadow-lg backdrop-blur-xl" aria-label="التنقل الرئيسي">
          <Link href="/" className="px-3 text-lg font-black text-[#14213d]">خِدمتي<span className="text-orange-500">.</span></Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">تسجيل الدخول</Link>
            <Link href="/register" className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-black text-white shadow-md shadow-orange-500/20 transition hover:bg-orange-600">إنشاء حساب</Link>
          </div>
        </nav>
      </header>

      <section className="relative isolate overflow-hidden bg-[#14213d] text-white">
        <div className="absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="absolute -bottom-36 left-0 -z-10 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-orange-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> تجربة وساطة مالية أوضح وأسهل
            </span>
            <h1 className="mt-6 text-3xl font-black leading-[1.5] sm:text-4xl lg:text-5xl">وساطتك المالية… <span className="text-orange-300">بخطوات واضحة</span> وثقة أكبر.</h1>
            <p className="mt-5 max-w-xl text-sm leading-8 text-slate-300 sm:text-base">خِدمتي بتجهّز تجربة منظمة لطلبات الوساطة بين الأطراف، من الاتفاق على العمولة إلى متابعة حالة العملية، مع مراجعة الإدارة وحماية بيانات كل مستخدم.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-6 py-3 font-black text-white shadow-lg shadow-orange-950/20 transition hover:-translate-y-0.5 hover:bg-orange-600">ابدأ بإنشاء حساب</Link>
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 py-3 font-bold text-white transition hover:bg-white/15">عندي حساب بالفعل</Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-300">
              <span>✓ موافقة ومراجعة الإدارة</span><span>✓ خصوصية بيانات الطرفين</span><span>✓ عمولة معلنة قبل الموافقة</span>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl">
            <TransferDemo />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
        <div className="text-center">
          <p className="text-xs font-black text-orange-600">وسائل الدفع والتحويل</p>
          <h2 className="mt-2 text-2xl font-black">وسائل مألوفة في مكان واحد</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-500">عرض تعريفي للوسائل التي ندرس دعمها. إتاحة كل وسيلة فعليًا تتوقف على اتفاق مزود الدفع والموافقات المطلوبة.</p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {paymentMethods.map((method) => (
            <article key={method.name} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-black ${method.color}`}>{method.short}</span>
              <h3 className="mt-3 text-sm font-black" dir="ltr">{method.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{method.description}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-center text-[11px] text-slate-400">ظهور اسم وسيلة الدفع هنا لا يعني أنها مفعّلة أو متاحة للتحويل حاليًا.</p>
      </section>

      <section className="bg-white px-5 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-black text-orange-600">ثقة ووضوح</p>
            <h2 className="mt-2 text-2xl font-black">كل طرف يعرف حقوقه وخطواته</h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {benefits.map((item) => (
              <article key={item.title} className="rounded-3xl border border-slate-100 bg-[#fbfcfe] p-6">
                <span className="text-3xl" aria-hidden="true">{item.icon}</span>
                <h3 className="mt-4 text-lg font-black">{item.title}</h3>
                <p className="mt-2 text-sm leading-8 text-slate-500">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-14">
        <div className="mx-auto max-w-5xl rounded-[28px] bg-gradient-to-l from-[#14213d] to-[#20395f] px-6 py-10 text-center text-white shadow-xl sm:px-12">
          <p className="text-xs font-bold text-orange-200">خِدمتي — وسيطك بخطوات أوضح</p>
          <h2 className="mt-3 text-2xl font-black sm:text-3xl">ابدأ حسابك وتابع تحديثات المنصة</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-300">تفعيل الحسابات ووسائل الدفع والعمليات يخضع للمراجعة والاعتماد قبل إتاحة الخدمات المالية.</p>
          <Link href="/register" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-7 py-3 font-black text-white hover:bg-orange-600">إنشاء حساب جديد</Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
        <p className="font-bold">خِدمتي — وسيطك بخطوات أوضح</p>
        <nav aria-label="روابط قانونية" className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Link href="/terms" className="font-semibold text-slate-600 hover:text-orange-600">الشروط والأحكام</Link>
          <Link href="/pricing" className="font-semibold text-slate-600 hover:text-orange-600">الأسعار والرسوم</Link>
        </nav>
        <p className="mt-4 text-xs">© 2026 — جميع الحقوق محفوظة.</p>
      </footer>
    </main>
  );
}
