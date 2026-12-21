import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const money = (value: number) => EGP(value);

export default async function PosDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!["SUPER_ADMIN", "STORE_MANAGER", "CASHIER"].includes(user.role)) redirect("/account");
  if (user.role === "CASHIER") redirect("/pos/sales");

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const [settings, productsCount, stockRows, salesToday, salesCount, recentSales, activeSuppliers] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "main" } }),
    prisma.product.count({ where: { isActive: true } }),
// Money is Western digits with the Egyptian pound sign, per the brand rule.
const EGP=(v:number)=>`${new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Math.round(Number(v)||0))} ج.م`;

    prisma.product.findMany({ where: { isActive: true }, select: { stockQuantity: true, minStock: true } }),
    prisma.sale.aggregate({ where: { createdAt: { gte: start }, status: "COMPLETED" }, _sum: { total: true } }),
    prisma.sale.count({ where: { createdAt: { gte: start }, status: "COMPLETED" } }),
    prisma.sale.findMany({ where: { status: "COMPLETED" }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, invoiceNo: true, total: true, createdAt: true, customerName: true } }),
    prisma.supplier.count(),
  ]);
  const lowStock = stockRows.filter((item) => item.stockQuantity <= item.minStock).length;
  const cards = [
    { label: "مبيعات اليوم", value: money(salesToday._sum.total || 0), detail: `${salesCount} فاتورة اليوم`, href: "/pos/reports", icon: "💰" },
    { label: "المنتجات", value: productsCount.toLocaleString("en-US"), detail: "منتج نشط في المخزون", href: "/pos/products", icon: "📦" },
    { label: "نواقص المخزون", value: lowStock.toLocaleString("en-US"), detail: "منتج عند حد التنبيه أو أقل", href: "/pos/products?filter=low", icon: "⚠️" },
    { label: "الموردون", value: activeSuppliers.toLocaleString("en-US"), detail: "مورد مسجل", href: "/pos/suppliers", icon: "🚚" },
  ];
  return <main dir="rtl" className="min-h-screen bg-[#f5f7fb] px-4 pb-10 pt-20 text-[#14213d] sm:px-6 sm:pt-24">
    <div className="mx-auto w-full max-w-7xl">
      <section className="overflow-hidden rounded-3xl bg-[#14213d] p-5 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div><p className="text-sm font-bold text-orange-300">نظام نقاط البيع POS</p><h1 className="mt-2 text-2xl font-black sm:text-3xl">{settings?.storeName || "متجري"}</h1><p className="mt-2 text-sm leading-7 text-slate-200">إدارة البيع والمخزون والمشتريات والحسابات من شاشة واحدة.</p></div>
          <Link href="/pos/sales" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-black text-white hover:bg-orange-600">＋ فتح شاشة الكاشير</Link>
        </div>
      </section>
      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => <Link key={card.label} href={card.href} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-orange-300 sm:p-5"><span className="text-2xl">{card.icon}</span><p className="mt-3 text-xs font-bold text-slate-500">{card.label}</p><p className="mt-1 text-2xl font-black tabular-nums">{card.value}</p><p className="mt-2 text-[11px] text-slate-500">{card.detail}</p></Link>)}
      </section>
      <section className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-black">آخر فواتير البيع</h2><p className="mt-1 text-xs text-slate-500">أحدث العمليات المسجلة</p></div><Link href="/pos/reports" className="text-xs font-bold text-orange-700">كل التقارير</Link></div>
          {recentSales.length ? <div className="mt-4 divide-y divide-slate-100">{recentSales.map((sale) => <div key={sale.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{sale.invoiceNo}</p><p className="mt-1 text-xs text-slate-500">{sale.customerName || "عميل نقدي"} · {sale.createdAt.toLocaleString("ar-EG")}</p></div><strong className="shrink-0 text-sm text-orange-700">{money(sale.total)}</strong></div>)}</div> : <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">لا توجد فواتير حتى الآن. ابدأ أول عملية بيع من شاشة الكاشير.</div>}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><h2 className="font-black">اختصارات سريعة</h2><div className="mt-4 grid grid-cols-2 gap-3">
          {[["🧾","بيع جديد","/pos/sales"],["📦","إضافة منتج","/pos/products"],["🗂️","أقسام المنتجات","/pos/categories"],["📋","حركة المخزون","/pos/inventory"],["🛒","تسجيل مشتريات","/pos/purchases"],["💸","المصروفات","/pos/expenses"],["📊","تقارير الأرباح","/pos/reports"],["👥","الموردون","/pos/suppliers"],["⚙️","إعدادات المتجر","/pos/settings"]].map(([icon,label,href]) => <Link key={href} href={href} className="flex min-h-20 items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-bold transition hover:border-orange-300 hover:bg-orange-50"><span className="text-xl">{icon}</span>{label}</Link>)}
        </div></div>
      </section>
    </div>
  </main>;
}
