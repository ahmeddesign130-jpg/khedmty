import { formatMoney as money, formatDateTime, formatNumber, startOfDay } from "@/lib/pos-time.mjs";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Shell, type NavItem } from "@/components/ui/shell";
import { Alert, Button, Card, CardHead, CardLink, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

const nav: NavItem[] = [
  { href: "/pos", label: "لوحة التحكم", icon: "home", group: "المتجر" },
  { href: "/pos/sales", label: "الكاشير", icon: "cart", group: "المتجر" },
  { href: "/pos/sales/history", label: "الفواتير", icon: "receipt", group: "المتجر" },
  { href: "/pos/products", label: "المنتجات", icon: "box", group: "المخزون" },
  { href: "/pos/inventory", label: "حركة المخزون", icon: "chart", group: "المخزون" },
  { href: "/pos/purchases", label: "المشتريات", icon: "truck", group: "المخزون" },
  { href: "/pos/suppliers", label: "الموردون", icon: "store", group: "المخزون" },
  { href: "/pos/expenses", label: "المصروفات", icon: "wallet", group: "المال" },
  { href: "/pos/reports", label: "التقارير", icon: "chart", group: "المال" },
  { href: "/pos/staff", label: "الموظفون", icon: "users", group: "الإدارة" },
  { href: "/pos/settings", label: "الإعدادات", icon: "settings", group: "الإدارة" },
];

const DAY = 24 * 60 * 60 * 1000;

export default async function PosDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!["SUPER_ADMIN", "STORE_MANAGER", "CASHIER"].includes(user.role)) redirect("/account");
  if (user.role === "CASHIER") redirect("/pos/sales");

  const start = startOfDay();
  const weekStart = new Date(start.getTime() - 6 * DAY);
  const yesterdayStart = new Date(start.getTime() - DAY);

  const [settings, productsCount, stockRows, salesToday, salesCount, salesYesterday, weekSales, recentSales, activeSuppliers, openSession] =
    await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "main" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true, stockQuantity: true, minStock: true } }),
      prisma.sale.aggregate({ where: { createdAt: { gte: start }, status: "COMPLETED" }, _sum: { total: true } }),
      prisma.sale.count({ where: { createdAt: { gte: start }, status: "COMPLETED" } }),
      prisma.sale.aggregate({ where: { createdAt: { gte: yesterdayStart, lt: start }, status: "COMPLETED" }, _sum: { total: true } }),
      prisma.sale.findMany({ where: { createdAt: { gte: weekStart }, status: "COMPLETED" }, select: { createdAt: true, total: true } }),
      prisma.sale.findMany({
        where: { status: "COMPLETED" },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, invoiceNo: true, total: true, createdAt: true, customerName: true, status: true },
      }),
      prisma.supplier.count(),
      prisma.cashSession.findFirst({ where: { closedAt: null }, select: { id: true } }),
    ]);

  const todayTotal = Number(salesToday._sum.total || 0);
  const yesterdayTotal = Number(salesYesterday._sum.total || 0);
  const change = yesterdayTotal > 0 ? ((todayTotal - yesterdayTotal) / yesterdayTotal) * 100 : todayTotal > 0 ? 100 : 0;
  const lowStock = stockRows.filter((item) => item.stockQuantity <= item.minStock).length;

  // The sparkline is the shop's own last seven days, bucketed on Cairo days.
  const dayKey = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  const buckets = new Map<string, number>();
  for (let index = 0; index < 7; index += 1) buckets.set(dayKey(new Date(start.getTime() - (6 - index) * DAY)), 0);
  for (const sale of weekSales) {
    const key = dayKey(sale.createdAt);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) || 0) + Number(sale.total || 0));
  }
  const series = [...buckets.values()];

  return (
    <Shell nav={nav} user={{ name: user.displayName || "مدير المتجر", role: user.role === "SUPER_ADMIN" ? "إدارة عليا" : "مدير متجر" }}>
      <PageTitle
        title={settings?.storeName || "متجري"}
        subtitle="مبيعات ومخزون وحسابات في مكان واحد"
        action={<Button href="/pos/sales">＋ فتح شاشة الكاشير</Button>}
      />

      {!openSession ? (
        <Alert tone="warn">
          لا توجد وردية مفتوحة الآن. افتح الوردية من شاشة الكاشير لتسجيل المبيعات النقدية في الخزنة.
        </Alert>
      ) : null}

      <div className="gx-stats">
        <StatCard
          label="مبيعات اليوم"
          value={money(todayTotal)}
          delta={{
            value: `${Math.abs(change).toFixed(1)}%`,
            direction: change > 0 ? "up" : change < 0 ? "down" : "flat",
            label: "عن أمس",
          }}
          points={series}
          icon="wallet"
        />
        <StatCard label="فواتير اليوم" value={formatNumber(salesCount)} unit="فاتورة" note={`متوسط ${money(salesCount ? todayTotal / salesCount : 0)}`} icon="receipt" />
        <StatCard label="نواقص المخزون" value={formatNumber(lowStock)} unit="منتج" note="عند حد التنبيه أو أقل" icon="alert" />
        <StatCard label="المنتجات النشطة" value={formatNumber(productsCount)} unit="منتج" note={`${formatNumber(activeSuppliers)} مورد مسجل`} icon="box" />
      </div>

      <Card>
        <CardHead title="آخر الفواتير" action={<CardLink href="/pos/sales/history">الكل ←</CardLink>} />
        {recentSales.length ? (
          <div className="gx-table-wrap">
            <table className="gx-table">
              <thead>
                <tr>
                  <th>الفاتورة</th>
                  <th>العميل</th>
                  <th>التاريخ</th>
                  <th>الحالة</th>
                  <th>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.invoiceNo}</td>
                    <td>{sale.customerName || "عميل نقدي"}</td>
                    <td style={{ color: "var(--ink-muted)" }}>{formatDateTime(sale.createdAt)}</td>
                    <td>
                      <Chip tone={sale.status === "COMPLETED" ? "ok" : "warn"}>{sale.status === "COMPLETED" ? "مدفوعة" : "آجل"}</Chip>
                    </td>
                    <td className="gx-num">{money(sale.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="receipt"
            title="لا توجد فواتير بعد"
            body="أول عملية بيع من شاشة الكاشير ستظهر هنا مع حالتها وإجماليها."
            action={<Button href="/pos/sales" variant="secondary">افتح الكاشير</Button>}
          />
        )}
      </Card>

      <Card>
        <CardHead title="يحتاج انتباهك" action={<CardLink href="/pos/products?filter=low">المخزون ←</CardLink>} />
        {lowStock ? (
          <div className="gx-table-wrap">
            <table className="gx-table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الكمية</th>
                  <th>حد التنبيه</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {stockRows
                  .filter((item) => item.stockQuantity <= item.minStock)
                  .slice(0, 5)
                  .map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td className="gx-num">{formatNumber(item.stockQuantity)}</td>
                      <td className="gx-num">{formatNumber(item.minStock)}</td>
                      <td>
                        <Chip tone={item.stockQuantity === 0 ? "danger" : "warn"}>{item.stockQuantity === 0 ? "نفد" : "قريب من النفاد"}</Chip>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="check" title="المخزون في أمان" body="لا يوجد صنف عند حد التنبيه الآن. ستظهر هنا أي أصناف تحتاج طلب." />
        )}
      </Card>
    </Shell>
  );
}
