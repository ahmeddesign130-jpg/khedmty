import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UiIcon } from "@/components/ui-icon";

const sections = [
  { title: "طلبات اعتماد الوسطاء", description: "افحص بيانات المتقدمين وملفاتهم، ثم وافق أو ارفض مع توضيح السبب.", href: "/admin/providers", icon: "users" as const, label: "مراجعة الطلبات", tone: "orange" },
  { title: "إدارة المستخدمين", description: "ابحث عن حسابات المستخدمين وراجع حالات الحسابات والإجراءات الإدارية.", href: "/admin/users", icon: "shield" as const, label: "إدارة الحسابات", tone: "navy" },
  { title: "عمليات الوساطة", description: "تابع الطلبات وحالاتها والأطراف المرتبطة بكل عملية.", href: "/admin/orders", icon: "repeat" as const, label: "فتح العمليات", tone: "blue" },
  { title: "مراجعة التحويلات", description: "افحص بيانات التحويل والإيصال يدويًا قبل تسجيل قرار المراجعة.", href: "/admin/payments", icon: "wallet" as const, label: "مراجعة الإيصالات", tone: "green" },
  { title: "إعدادات المنصة", description: "إدارة إعدادات التشغيل والرسوم المتاحة.", href: "/admin/settings", icon: "settings" as const, label: "فتح الإعدادات", tone: "navy" },
  { title: "مركز الأمن السيبراني", description: "افحص إعدادات أمان خِدمتي واكتشف الملاحظات الأمنية مع توصيات الإصلاح.", href: "/admin/security", icon: "shield" as const, label: "فتح مركز الأمان", tone: "navy" },
  { title: "الإشعارات", description: "تابع التنبيهات المرتبطة بحساب الإدارة.", href: "/notifications", icon: "bell" as const, label: "عرض التنبيهات", tone: "blue" },
];

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/pos");
  redirect("/pos");

  return (
    <main dir="rtl" className="min-h-screen bg-[#f3f5f9] text-[#14213d]">
      <header className="bg-[#14213d] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="text-2xl font-black text-orange-400">خِدمتي</Link>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-xl bg-[#243653] px-3 py-2 text-sm font-bold sm:inline-flex"><UiIcon name="shield" size={17}/> الإدارة العليا</span>
            <Link href="/settings" aria-label="الإعدادات" className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#243653]"><UiIcon name="settings" size={19}/></Link>
            <form action="/api/auth/logout" method="POST"><button className="flex h-10 items-center gap-2 rounded-xl bg-[#243653] px-3 text-sm font-bold"><UiIcon name="log-out" size={17}/> خروج</button></form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        <section className="rounded-[26px] bg-[#14213d] p-5 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-orange-300">مركز التحكم</p>
              <h1 className="mt-2 text-2xl font-black sm:text-3xl">لوحة إدارة خِدمتي</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">أدر الوسطاء والحسابات وطلبات الوساطة ومراجعة التحويلات من مكان واحد.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#243653] p-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-[#14213d]"><UiIcon name="shield" size={25}/></span>
              <div><p className="font-extrabold">مرحبًا، {user.displayName || 'المسؤول'}</p><p className="mt-1 text-xs text-slate-300">صلاحية الإدارة العليا</p></div>
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-4"><p className="text-xs font-extrabold text-orange-600">إدارة المنصة</p><h2 className="mt-1 text-xl font-black">الأقسام الرئيسية</h2><p className="mt-1 text-sm text-slate-600">اضغط على القسم لفتح أدواته ومتابعة تفاصيله.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sections.map((item) => <Link key={item.href} href={item.href} className="group flex min-h-52 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fff1e8] text-orange-700"><UiIcon name={item.icon} size={24}/></span>
                <span className="rounded-full bg-[#f1f3f7] px-3 py-1 text-xs font-bold text-slate-600">إدارة</span>
              </div>
              <h3 className="mt-5 text-lg font-extrabold">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-7 text-slate-600">{item.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-orange-700">{item.label}<UiIcon name="arrow-left" size={17}/></span>
            </Link>)}
          </div>
        </section>

        <section className="mt-7 rounded-2xl border border-orange-200 bg-[#fff8f2] p-4 sm:p-5">
          <div className="flex items-start gap-3"><UiIcon name="help" size={22} className="mt-0.5 shrink-0 text-orange-700"/><div><h2 className="font-extrabold text-[#14213d]">تنبيه تشغيلي مهم</h2><p className="mt-1 text-sm leading-7 text-slate-700">لا تعتمد أي تحويل من صورة الإيصال وحدها. يجب التحقق من وصول المبلغ فعليًا، ولا تُعرض المنصة كجهة حفظ أموال أو ضمان مالي قبل توفير ترتيب قانوني ومزود دفع مرخص.</p></div></div>
        </section>
        <footer className="mt-8 border-t border-slate-200 py-5 text-xs text-slate-500">خِدمتي — مهارتك تستحق التميز</footer>
      </div>
    </main>
  );
}
