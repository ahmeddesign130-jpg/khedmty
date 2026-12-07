import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UiIcon } from "@/components/ui-icon";

export default async function ProviderPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPER_ADMIN") redirect("/admin");
  if (user.role !== "PROVIDER") redirect("/account");
  if (user.status === "PENDING") redirect("/pending");
  if (user.status === "SUSPENDED") redirect("/login?error=suspended");
  const actions = [
    { href:"/provider/orders", icon:"clipboard-list" as const, title:"طلبات الوساطة", desc:"راجع الطلبات المسندة إليك وتابع مراحلها.", cta:"فتح الطلبات" },
    { href:"/provider/orders", icon:"wallet" as const, title:"مستحقاتي", desc:"راجع سجل العمليات والمستحقات المسجلة.", cta:"عرض السجل" },
    { href:"/settings", icon:"settings" as const, title:"بيانات الحساب", desc:"حدّث بيانات التواصل وإعدادات حسابك.", cta:"الإعدادات" },
  ];
  return <main dir="rtl" className="khedmty-dashboard min-h-screen bg-[#f4f6fa] text-[#17243d]">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4"><Link href="/" className="text-xl font-extrabold text-[#14213d]">خِدمتي</Link><div className="flex gap-2"><Link href="/settings" className="rounded-xl border border-slate-200 p-3"><UiIcon name="settings" size={19}/></Link><form action="/api/auth/logout" method="POST"><button className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold">خروج</button></form></div></div></header>
    <section className="mx-auto max-w-5xl px-4 py-7 sm:py-10">
      <div className="rounded-3xl bg-[#14213d] p-6 text-white sm:p-9"><p className="text-sm font-bold text-orange-300">مساحة الوسيط</p><h1 className="mt-2 text-2xl font-bold">أهلاً بيك في لوحة الوسيط 👋</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">من هنا تتابع طلبات الوساطة المسندة إليك، وتراجع حالة التحويلات والمستحقات المسجلة.</p></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2">{actions.map(a=><Link key={a.title} href={a.href} className="rounded-2xl border border-slate-200 bg-white p-6 hover:border-orange-300"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><UiIcon name={a.icon} size={24}/></span><h2 className="mt-4 text-lg font-bold">{a.title}</h2><p className="mt-2 text-sm leading-7 text-slate-600">{a.desc}</p><span className="mt-4 inline-flex rounded-xl bg-[#14213d] px-5 py-3 text-sm font-bold text-white">{a.cta}</span></Link>)}</div>
      <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">لا تحول أموال العملاء إلى حساب خِدمتي ولا تعرض العملية كمكتملة اعتمادًا على صورة إيصال فقط. يلزم التحقق الفعلي من التحويل ووجود آلية تشغيل مرخصة قبل تفعيل التسوية المالية.</p>
    </section>
  </main>;
}
