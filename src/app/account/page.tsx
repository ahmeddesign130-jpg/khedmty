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
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4"><Link href="/" className="text-xl font-extrabold text-[#14213d]">خِدمتي</Link><div className="flex items-center gap-2"><Link href="/settings" aria-label="الإعدادات" className="rounded-xl border border-slate-200 p-3"><UiIcon name="settings" size={19}/></Link><form action="/api/auth/logout" method="POST"><button className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold">خروج</button></form></div></div></header>
    <section className="mx-auto max-w-5xl px-4 py-7 sm:py-10">
      <div className="rounded-3xl bg-[#14213d] p-6 text-white sm:p-9"><p className="text-sm font-bold text-orange-300">حساب العميل</p><h1 className="mt-2 text-2xl font-bold">أهلاً بيك في خِدمتي 👋</h1><p className="mt-3 max-w-xl text-sm leading-7 text-slate-200">أنشئ طلب وساطة، اختر وسيلة التحويل، وراجع عرض الوسيط والعمولة قبل الموافقة. تابع كل خطوة من مكان واحد.</p></div>
      <div className="mt-7"><h2 className="text-lg font-bold">خدمات الوساطة</h2><p className="mt-1 text-sm text-slate-600">إدارة طلبات التحويل والتواصل مع الوسطاء.</p></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">\n        <Link href="/search" className="rounded-2xl border border-orange-200 bg-white p-6 hover:border-orange-400"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><UiIcon name="search" size={24}/></span><h3 className="mt-4 text-lg font-bold">ابحث عن وسيط</h3><p className="mt-2 text-sm leading-7 text-slate-600">ابحث بالمبلغ المطلوب وشاهد الوسطاء الذين لديهم رصيد متاح يكفي العملية.</p><span className="mt-4 inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white">ابدأ البحث</span></Link>
        <Link href="/orders" className="rounded-2xl border border-slate-200 bg-white p-6 hover:border-orange-300"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><UiIcon name="repeat" size={24}/></span><h3 className="mt-4 text-lg font-bold">طلباتي وعملياتي</h3><p className="mt-2 text-sm leading-7 text-slate-600">تابع حالة الطلبات، مراجعة الإيصالات، وتحديثات الإدارة.</p><span className="mt-4 inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white">متابعة العمليات</span></Link>
        <Link href="/pricing" className="rounded-2xl border border-slate-200 bg-white p-6 hover:border-orange-300"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><UiIcon name="credit-card" size={24}/></span><h3 className="mt-4 text-lg font-bold">العمولات والرسوم</h3><p className="mt-2 text-sm leading-7 text-slate-600">راجع طريقة احتساب العمولة وتقسيمها قبل بدء أي عملية.</p><span className="mt-4 inline-flex rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold">معرفة الرسوم</span></Link>
      </div>
      <div className="mt-6 rounded-2xl border border-orange-200 bg-white p-5"><h2 className="font-bold">تنبيه مهم قبل التحويل</h2><p className="mt-2 text-sm leading-7 text-slate-600">رفع صورة الإيصال لا يثبت وصول الأموال. لا تعتبر العملية مكتملة إلا بعد التحقق الفعلي من التحويل وتحديث حالة الطلب من الجهة المخولة.</p></div>
    </section>
  </main>;
}
