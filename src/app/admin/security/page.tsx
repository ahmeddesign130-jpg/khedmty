import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { SecurityScanner } from "@/components/admin-security-scanner";

export const metadata = { title: "مركز الأمن السيبراني | تجاري" };

export default async function AdminSecurityPage({ searchParams }: { searchParams: Promise<{ fail?: string }> }) {
  // TEMPORARY verification probe: removed in the next commit.
  const { fail } = await searchParams;
  if (fail === "forced") throw new Error("FORCED_STORE_FAILURE_FOR_VERIFICATION");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN" || user.status !== "ACTIVE") redirect("/account");

  return (
    <main dir="rtl" className="min-h-screen bg-[#f3f5f9] px-4 py-6 text-[#14213d] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm font-bold text-orange-700">← العودة إلى لوحة الإدارة</Link>
        <header className="mt-5 rounded-3xl bg-[#14213d] p-6 text-white sm:p-8">
          <p className="text-sm font-bold text-orange-300">للإدارة العليا فقط</p>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">مركز الأمن السيبراني</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">فحص أمني آمن لتجاري، مع تقرير واضح بالملاحظات ومستويات الخطورة وخطوات المعالجة.</p>
        </header>
        <SecurityScanner />
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">هذا الإصدار ينفّذ فحصًا سلبيًا منخفض التأثير لرؤوس أمان الموقع فقط. لا ينفّذ استغلالًا للثغرات أو تخمين كلمات المرور أو تعطيل الخدمات، ولا يفحص نطاقات خارج تجاري.</p>
      </div>
    </main>
  );
}
