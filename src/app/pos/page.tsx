import { formatMoney as money, formatDateTimeLatin, formatNumber, startOfDay } from "@/lib/pos-time.mjs";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Shell, type NavItem } from "@/components/ui/shell";
import { Alert, Button, Card, CardHead, CardLink, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

const nav: NavItem[] = [
  { href: "/pos", label: "Dashboard", icon: "home", group: "Store" },
  { href: "/pos/sales", label: "Cashier", icon: "cart", group: "Store" },
  { href: "/pos/sales/history", label: "Invoices", icon: "receipt", group: "Store" },
  { href: "/pos/products", label: "Products", icon: "box", group: "Stock" },
  { href: "/pos/inventory", label: "Stock movements", icon: "chart", group: "Stock" },
  { href: "/pos/purchases", label: "Purchases", icon: "truck", group: "Stock" },
  { href: "/pos/suppliers", label: "Suppliers", icon: "store", group: "Stock" },
  { href: "/pos/expenses", label: "Expenses", icon: "wallet", group: "Money" },
  { href: "/pos/reports", label: "Reports", icon: "chart", group: "Money" },
  { href: "/pos/staff", label: "Staff", icon: "users", group: "Administration" },
  { href: "/pos/settings", label: "Settings", icon: "settings", group: "Administration" },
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
    <Shell nav={nav} user={{ name: user.displayName || "Store manager", role: user.role === "SUPER_ADMIN" ? "Owner" : "Store manager" }}>
      <PageTitle
        title={settings?.storeName || "My store"}
        subtitle="Sales, stock and accounts in one place"
        action={<Button href="/pos/sales">＋ Open the cashier</Button>}
      />

      {!openSession ? (
        <Alert tone="warn">
          No shift is open right now. Open the shift from the cashier screen to record cash sales in the till.
        </Alert>
      ) : null}

      <div className="gx-strip">
        <div className="gx-strip-item">
          <span className="gx-strip-label">Sales today</span>
          <span className="gx-strip-value">{money(todayTotal)}</span>
          <span className="gx-strip-delta" data-up={change > 0 ? "true" : undefined} data-down={change < 0 ? "true" : undefined}>
            {`${Math.abs(change).toFixed(1)}% vs yesterday`}
          </span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Invoices today</span>
          <span className="gx-strip-value">{formatNumber(salesCount)}</span>
          <span className="gx-strip-delta">{`Average ${money(salesCount ? todayTotal / salesCount : 0)}`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Stock running low</span>
          <span className="gx-strip-value">{formatNumber(lowStock)}</span>
          <span className="gx-strip-delta">At or below the alert level</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Active products</span>
          <span className="gx-strip-value">{formatNumber(productsCount)}</span>
          <span className="gx-strip-delta">{`${formatNumber(activeSuppliers)} suppliers registered`}</span>
        </div>
      </div>

      <Card>
        <CardHead title="Latest invoices" action={<CardLink href="/pos/sales/history">All ←</CardLink>} />
        {recentSales.length ? (
          <div className="gx-table-wrap">
            <table className="gx-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.invoiceNo}</td>
                    <td>{sale.customerName || "Cash customer"}</td>
                    <td style={{ color: "var(--ink-muted)" }}>{formatDateTimeLatin(sale.createdAt)}</td>
                    <td>
                      <Chip tone={sale.status === "COMPLETED" ? "ok" : "warn"}>{sale.status === "COMPLETED" ? "Paid" : "On credit"}</Chip>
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
            title="No invoices yet"
            body="The first sale from the cashier screen appears here with its status and total."
            action={<Button href="/pos/sales" variant="secondary">Open the cashier</Button>}
          />
        )}
      </Card>

      <Card>
        <CardHead title="Needs your attention" action={<CardLink href="/pos/products?filter=low">Stock ←</CardLink>} />
        {lowStock ? (
          <div className="gx-table-wrap">
            <table className="gx-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Alert level</th>
                  <th>Status</th>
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
                        <Chip tone={item.stockQuantity === 0 ? "danger" : "warn"}>{item.stockQuantity === 0 ? "Out" : "Nearly out"}</Chip>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="check" title="Stock is fine" body="No item is at its alert level right now. Anything that needs ordering appears here." />
        )}
      </Card>
    </Shell>
  );
}
