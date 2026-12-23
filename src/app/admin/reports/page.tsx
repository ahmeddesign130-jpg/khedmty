import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Card, CardHead, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* The platform's numbers, as the rows say them.
 *
 * Everything here is a sum over real rows in the last six months, bucketed by
 * the Cairo month the row happened in rather than the server's month, because
 * the first two hours of a Cairo morning are the previous day in UTC. No target,
 * no projection, no estimate: a month with nothing in it shows zero. */

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function cairoMonth(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value || "1970");
  const month = Number(parts.find((part) => part.type === "month")?.value || "1");
  return { year, month };
}

function monthKey(date: Date): string {
  const { year, month } = cairoMonth(date);
  return `${year}-${String(month).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-");
  const name = MONTHS[Number(month) - 1] || month;
  return `${name} ${year}`;
}

/** The last six Cairo months, oldest first, as keys and labels. */
function lastSixMonths(): { key: string; label: string }[] {
  const { year, month } = cairoMonth(new Date());
  const list: { key: string; label: string }[] = [];
  for (let back = 5; back >= 0; back -= 1) {
    const index = year * 12 + (month - 1) - back;
    const y = Math.floor(index / 12);
    const m = (index % 12) + 1;
    const key = `${y}-${String(m).padStart(2, "0")}`;
    list.push({ key, label: monthLabel(key) });
  }
  return list;
}

export default async function AdminReports() {
  const owner = await requireAdmin("REPORTS");

  const now = new Date();
  const since = new Date(now.getTime() - 1000 * 60 * 60 * 24 * 183);

  const [storePayments, storeOrders, serviceOrders, newAccounts, topStoreRows, activeStores, accounts, pendingReceipts] =
    await Promise.all([
      prisma.storePayment.findMany({
        where: { status: "APPROVED", reviewedAt: { gte: since } },
        select: { amount: true, reviewedAt: true, createdAt: true },
      }),
      prisma.storeOrder.findMany({
        // A test store's orders are kept and shown, but never counted here.
        where: { placedAt: { gte: since }, status: { not: "CANCELLED" }, store: { isTest: false } },
        select: { total: true, placedAt: true, status: true },
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "REJECTED"] } },
        select: { total: true, commission: true, createdAt: true },
      }),
      prisma.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.storeOrder.groupBy({
        by: ["storeId"],
        where: { placedAt: { gte: since }, status: { not: "CANCELLED" }, store: { isTest: false } },
        _sum: { total: true },
        _count: { _all: true },
        orderBy: { _sum: { total: "desc" } },
        take: 5,
      }),
      prisma.store.count({ where: { status: "ACTIVE" } }),
      prisma.user.count(),
      prisma.payment.count({ where: { status: "PENDING_REVIEW" } }),
    ]);

  const months = lastSixMonths();
  const subscriptionByMonth = new Map<string, number>();
  const storeSalesByMonth = new Map<string, number>();
  const servicesByMonth = new Map<string, number>();
  const accountsByMonth = new Map<string, number>();

  for (const payment of storePayments) {
    const at = payment.reviewedAt || payment.createdAt;
    const key = monthKey(at);
    subscriptionByMonth.set(key, (subscriptionByMonth.get(key) || 0) + payment.amount);
  }
  for (const order of storeOrders) {
    const key = monthKey(order.placedAt);
    storeSalesByMonth.set(key, (storeSalesByMonth.get(key) || 0) + order.total);
  }
  for (const order of serviceOrders) {
    const key = monthKey(order.createdAt);
    servicesByMonth.set(key, (servicesByMonth.get(key) || 0) + order.total);
  }
  for (const account of newAccounts) {
    const key = monthKey(account.createdAt);
    accountsByMonth.set(key, (accountsByMonth.get(key) || 0) + 1);
  }

  const subscriptionTotal = storePayments.reduce((sum, payment) => sum + payment.amount, 0);

  // An order is worth what it says the moment it is placed, but it is not revenue
  // until it is paid or confirmed. Keeping the two apart stops a pile of pending
  // baskets from reading as sales.
  const RECOGNISED = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"];
  const placedValueTotal = storeOrders.reduce((sum, order) => sum + order.total, 0);
  const recognisedOrders = storeOrders.filter((order) => RECOGNISED.includes(order.status));
  const storeSalesTotal = recognisedOrders.reduce((sum, order) => sum + order.total, 0);
  const serviceTotal = serviceOrders.reduce((sum, order) => sum + order.total, 0);
  const commissionTotal = serviceOrders.reduce((sum, order) => sum + order.commission, 0);

  const topStoreIds = topStoreRows.map((row) => row.storeId);
  const topStores = topStoreIds.length
    ? await prisma.store.findMany({ where: { id: { in: topStoreIds } }, select: { id: true, name: true, slug: true } })
    : [];
  const storeName = (id: string) => topStores.find((store) => store.id === id)?.name || "متجر محذوف";

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: owner.isOwner ? "مالك المنصة" : "مشرف" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle
        title="التقارير"
        subtitle="آخر ستة أشهر من الأرقام الحقيقية: الاشتراكات، والمبيعات المعترف بها، وقيمة الطلبات كما طُلبت، والخدمات. طلبات المتاجر المعلَّمة كاختبار لا تدخل في أي رقم."
      />

      <div className="gx-grid gx-grid-stats">
        <StatCard label="اشتراكات محصّلة" value={formatMoney(subscriptionTotal)} icon="wallet" note="إيصالات معتمدة في آخر ستة أشهر" />
        <StatCard
          label="مبيعات معترف بها"
          value={formatMoney(storeSalesTotal)}
          icon="cart"
          note={`${formatNumber(recognisedOrders.length)} طلباً مدفوعاً أو مؤكداً`}
        />
        <StatCard
          label="قيمة الطلبات كما طُلبت"
          value={formatMoney(placedValueTotal)}
          icon="receipt"
          note={`${formatNumber(storeOrders.length)} طلباً، منها ${formatNumber(storeOrders.length - recognisedOrders.length)} لم يُدفع بعد`}
        />
        <StatCard label="طلبات الخدمات" value={formatMoney(serviceTotal)} icon="receipt" note={`عمولة المنصة ${formatMoney(commissionTotal)}`} />
        <StatCard label="حسابات جديدة" value={formatNumber(newAccounts.length)} icon="users" note={`${accounts} حساباً على المنصة الآن`} />
      </div>

      <Card>
        <CardHead title="الشهر بالشهر" />
        <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
          <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
            <Chip tone="info">متاجر نشطة · {activeStores}</Chip>
            <Chip tone={pendingReceipts > 0 ? "warn" : "ok"}>إيصالات بانتظار القرار · {pendingReceipts}</Chip>
          </div>
          {months.map((month) => (
            <div
              key={month.key}
              className="gx-card"
              style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}
            >
              <strong style={{ minWidth: 120 }}>{month.label}</strong>
              <span>اشتراكات: {formatMoney(subscriptionByMonth.get(month.key) || 0)}</span>
              <span>متاجر: {formatMoney(storeSalesByMonth.get(month.key) || 0)}</span>
              <span>خدمات: {formatMoney(servicesByMonth.get(month.key) || 0)}</span>
              <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginInlineStart: "auto" }}>
                حسابات جديدة: {formatNumber(accountsByMonth.get(month.key) || 0)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="أعلى المتاجر مبيعاً" />
        {topStoreRows.length === 0 ? (
          <EmptyState icon="store" title="لا مبيعات بعد" body="أول طلب من متجر يظهر هنا بمجموعه." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {topStoreRows.map((row) => (
              <div key={row.storeId} style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{storeName(row.storeId)}</strong>
                <span>{formatMoney(row._sum.total || 0)}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{row._count._all} طلب</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="آخر تحديث" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          هذه الأرقام تُقرأ من قاعدة البيانات في كل مرة تفتح الصفحة، آخر قراءة {formatDateTime(now)}.
        </p>
      </Card>
    </Shell>
  );
}
