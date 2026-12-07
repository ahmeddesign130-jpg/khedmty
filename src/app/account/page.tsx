import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { UiIcon } from "@/components/ui-icon";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPER_ADMIN") redirect("/admin");
  if (user.role === "PROVIDER") { if (user.status === "PENDING") redirect("/pending"); redirect("/provider"); }
  return <main dir="rtl" className="khedmty-dashboard min-h-screen bg-[#f4f6fa] text-[#17243d]">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-7">
      <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-[#14213d]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">خ</span> خِدمتي</Link>
      <div className="flex items-center gap-2"><Link href="/settings" aria-label="الإعدادات" className="rounded-xl border border-slate-200 p-3 text-[#14213d]"><UiIcon name="settings" size={19}/></Link><form action="/api/auth/logout" method="POST"><button className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold">خروج</button></form></div>
    </div></header>
    <section className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-10">
      <div className="relative overflow-hidden rounded-[28px] bg-[#14213d] p-6 text-white shadow-xl sm:p-9"><div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-orange-500/20 blur-3xl"/><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-sm font-bold text-orange-300">مساحة العميل</p><h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">أهلاً بيك في خِدمتي 👋</h1><p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">كل طلباتك وخدماتك في مكان واحد. اختار الخدمة المناسبة وتابع تفاصيل طلبك بسهولة.</p></div><div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-3xl">👤</div></div></div>
      <div className="mt-7 flex items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold text-[#14213d]">تبدأ منين؟</h2><p className="mt-1 text-sm text-slate-500">اختصارات سريعة لأهم خدمات حسابك</p></div></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Link href="/services" className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg sm:p-7"><div className="flex items-start justify-between"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><UiIcon name="search" size={28}/></span><span className="text-2xl text-slate-300 transition group-hover:-translate-x-1 group-hover:text-orange-500">←</span></div><h3 className="mt-5 text-xl font-extrabold">تصفح الخدمات</h3><p className="mt-2 text-sm leading-7 text-slate-500">ابحث عن الخدمة اللي محتاجها، وشوف التفاصيل والأسعار قبل ما تطلب.</p><span className="mt-5 inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-white">اكتشف الخدمات</span></Link>
        <Link href="/orders" className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg sm:p-7"><div className="flex items-start justify-between"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><UiIcon name="shopping-bag" size={28}/></span><span className="text-2xl text-slate-300 transition group-hover:-translate-x-1 group-hover:text-orange-500">←</span></div><h3 className="mt-5 text-xl font-extrabold">طلباتي</h3><p className="mt-2 text-sm leading-7 text-slate-500">تابع حالة طلباتك ومواعيد التسليم وتفاصيل كل عملية.</p><span className="mt-5 inline-flex rounded-xl border border-slate-200 px-5 py-3 text-sm font-extrabold text-[#14213d]">متابعة الطلبات</span></Link>
      </div>
      <section className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 sm:p-7"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><UiIcon name="briefcase" size={25}/></span><div><h2 className="text-lg font-extrabold">عندك مهارة؟ انضم كمقدم خدمة</h2><p className="mt-1 max-w-2xl text-sm leading-7 text-slate-500">قدّم طلب الانضمام، وبعد مراجعة بياناتك تقدر تعرض خدماتك للعملاء.</p></div></div><Link href="/provider/apply" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#14213d] px-5 text-sm font-extrabold text-white hover:bg-[#20395f]">ابدأ طلب الانضمام</Link></div></section>
    </section>
  </main>;
}
