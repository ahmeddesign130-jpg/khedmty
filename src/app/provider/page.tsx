import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UiIcon } from "@/components/ui-icon";

export default async function ProviderPage({ searchParams }: { searchParams: Promise<{ switch?: string }> }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPER_ADMIN") redirect("/admin");
  if (user.role !== "PROVIDER") redirect("/account");
  if (user.status === "PENDING") redirect("/pending");
  if (user.status === "SUSPENDED") redirect("/login?error=suspended");

  const actions = [
    { href:"/provider/services", icon:"briefcase", title:"إدارة خدماتي", desc:"أضف خدماتك وعدّل تفاصيلها وتابع حالة مراجعتها.", cta:"فتح الخدمات", tone:"orange" },
    { href:"/provider/orders", icon:"clipboard-list", title:"طلبات العملاء", desc:"راجع الطلبات الجديدة وتابع التنفيذ والتسليم.", cta:"عرض الطلبات", tone:"blue" },
    { href:"/provider/services", icon:"plus-circle", title:"إضافة خدمة", desc:"اعرض مهارتك في خدمة واضحة بتفاصيل وسعر محدد.", cta:"إضافة خدمة جديدة", tone:"violet" },
    { href:"/provider/orders", icon:"chart", title:"متابعة الأداء", desc:"راجع الطلبات الجارية والمنجزة من صفحة الطلبات.", cta:"متابعة الأداء", tone:"green" },
  ] as const;
  return <main dir="rtl" className="khedmty-dashboard min-h-screen bg-[#f4f6fa] text-[#17243d]">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-7"><Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-[#14213d]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">خ</span> خِدمتي</Link><div className="flex items-center gap-2"><Link href="/settings" aria-label="الإعدادات" className="rounded-xl border border-slate-200 p-3"><UiIcon name="settings" size={19}/></Link><form action="/api/auth/logout" method="POST"><button className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold">خروج</button></form></div></div></header>
    <section className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-10">
      {params.switch === "orders" && <p role="alert" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold leading-7 text-amber-900">لا يمكن الرجوع لحساب العميل الآن؛ عندك طلبات قيد التنفيذ. أنهِ الطلبات الحالية أولًا حفاظًا على حقوق العملاء، وبعدها تقدر تبدّل لحساب العميل.</p>}
      <div className="relative overflow-hidden rounded-[28px] bg-[#14213d] p-6 text-white shadow-xl sm:p-9"><div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-orange-500/20 blur-3xl"/><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-sm font-bold text-orange-300">لوحة مقدم الخدمة</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">أهلاً بيك في مساحتك 👋</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">من هنا تقدر تدير خدماتك وتتابع طلبات العملاء وتنظم شغلك لحد التسليم.</p></div><div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-3xl">💼</div></div></div>
      <div className="mt-7"><h2 className="text-xl font-extrabold">إدارة شغلك</h2><p className="mt-1 text-sm text-slate-500">كل أدوات مقدم الخدمة في مكان واحد</p></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {actions.map((a)=><Link key={a.title} href={a.href} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg sm:p-7"><div className="flex items-start justify-between"><span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${a.tone==="orange"?"bg-orange-50 text-orange-600":a.tone==="blue"?"bg-blue-50 text-blue-700":a.tone==="violet"?"bg-violet-50 text-violet-700":"bg-emerald-50 text-emerald-700"}`}><UiIcon name={a.icon} size={27}/></span><span className="text-2xl text-slate-300 transition group-hover:-translate-x-1 group-hover:text-orange-500">←</span></div><h3 className="mt-5 text-xl font-extrabold">{a.title}</h3><p className="mt-2 min-h-14 text-sm leading-7 text-slate-500">{a.desc}</p><span className="mt-4 inline-flex rounded-xl bg-[#14213d] px-5 py-3 text-sm font-extrabold text-white group-hover:bg-orange-500">{a.cta}</span></Link>)}
      </div>
    </section>
  </main>;
}
