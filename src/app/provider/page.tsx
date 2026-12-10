import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UiIcon } from "@/components/ui-icon";
import WalletSettings from "./WalletSettings";

const panels = [
  { href: "/provider/orders", icon: "clipboard-list" as const, title: "طلباتي المسندة", description: "افتح الطلبات المرتبطة بحسابك، وراجع تفاصيل كل طلب وحالته.", action: "عرض الطلبات" },
  { href: "/provider/orders", icon: "wallet" as const, title: "سجل المستحقات", description: "راجع تفاصيل المبالغ المسجلة داخل الطلبات. لا يتم عرض رصيد غير مؤكد.", action: "فتح السجل" },
  { href: "/settings", icon: "user" as const, title: "ملفي وبياناتي", description: "راجع بيانات الحساب ووسائل التواصل وإعداداتك.", action: "إدارة الملف" },
  { href: "/notifications", icon: "bell" as const, title: "التنبيهات", description: "تابع تحديثات الطلبات ورسائل المنصة.", action: "عرض التنبيهات" },
];

export default async function ProviderPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPER_ADMIN") redirect("/admin");
  if (user.role !== "PROVIDER") redirect("/account");
  if (user.status === "PENDING") redirect("/pending");
  if (user.status === "SUSPENDED") redirect("/login?error=suspended");

  return (
    <main dir="rtl" className="min-h-screen bg-[#f3f5f9] text-[#14213d]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="text-2xl font-black text-[#14213d]">خِدمتي</Link>
          <div className="flex items-center gap-2">
            <Link href="/settings" aria-label="الإعدادات" className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white"><UiIcon name="settings" size={19}/></Link>
            <form action="/api/auth/logout" method="POST"><button className="flex h-10 items-center gap-2 rounded-xl bg-[#14213d] px-3 text-sm font-bold text-white"><UiIcon name="log-out" size={17}/> خروج</button></form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <section className="rounded-[26px] bg-[#14213d] p-5 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-orange-300">مساحة الوسيط</p>
              <h1 className="mt-2 text-2xl font-black sm:text-3xl">أهلاً {user.displayName || 'بك'} 👋</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">من هنا تتابع عمليات الوساطة المسندة إليك، وتراجع تفاصيلها وحالة كل طلب.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#243653] p-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-[#14213d]"><UiIcon name="badge-check" size={24}/></span>
              <div><p className="font-extrabold">حساب وسيط نشط</p><p className="mt-1 text-xs text-slate-300">يمكنك متابعة الطلبات</p></div>
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-4"><p className="text-xs font-extrabold text-orange-700">إدارة حسابك</p><h2 className="mt-1 text-xl font-black">أدوات الوسيط</h2></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {panels.map((panel) => <Link key={panel.title} href={panel.href} className="group flex min-h-44 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-md">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fff1e8] text-orange-700"><UiIcon name={panel.icon} size={24}/></span>
              <h2 className="mt-4 text-lg font-extrabold">{panel.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-7 text-slate-600">{panel.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-orange-700">{panel.action}<UiIcon name="arrow-left" size={17}/></span>
            </Link>)}
          </div>
        </section>

        <WalletSettings />
        <section className="mt-7 rounded-2xl border border-amber-200 bg-[#fff8e8] p-4 sm:p-5">
          <div className="flex items-start gap-3"><UiIcon name="help" size={22} className="mt-0.5 shrink-0 text-amber-700"/><div><h2 className="font-extrabold">حماية أموال العملاء</h2><p className="mt-1 text-sm leading-7 text-amber-950">لا تطلب من العميل تحويل الأموال إلى حساب خِدمتي، ولا تعتبر صورة الإيصال دليلًا نهائيًا على الدفع. لا تُسجل العملية كمكتملة إلا بعد التحقق الفعلي من التحويل وفق آلية تشغيل معتمدة.</p></div></div>
        </section>
        <footer className="mt-8 border-t border-slate-200 py-5 text-xs text-slate-500">خِدمتي — مهارتك تستحق التميز</footer>
      </div>
    </main>
  );
}
