import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Card, CardHead, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* Every order on the platform, both kinds: a service order between a customer
   and a service provider, and a store order between a customer and a shop. The
   page is read-only on purpose — an order's state moves through the workflow
   that owns it, not from a list — and the counts are the real rows. */

const SERVICE_STATUS: Record<string, string> = {
  WAITING_PROVIDER_ACCEPTANCE: "بانتظار موافقة المزوّد",
  PENDING_PAYMENT: "Awaiting payment",
  PAYMENT_REVIEW: "مراجعة الدفع",
  PAID: "Paid",
  IN_PROGRESS: "قيد التنفيذ",
  DELIVERED: "Delivered",
  DELIVERY_REVIEW: "مراجعة التسليم",
  REVISION_REQUESTED: "طلب تعديل",
  COMPLETED: "مكتمل",
  CANCELLED: "Cancelled",
  REJECTED: "مرفوض",
};

const STORE_STATUS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

function tone(status: string): "ok" | "warn" | "danger" | "info" | "neutral" {
  if (["COMPLETED", "DELIVERED", "PAID"].includes(status)) return "ok";
  if (["CANCELLED", "REJECTED", "REFUNDED"].includes(status)) return "danger";
  if (["PENDING_PAYMENT", "PAYMENT_REVIEW", "WAITING_PROVIDER_ACCEPTANCE", "DELIVERY_REVIEW", "REVISION_REQUESTED"].includes(status)) return "warn";
  if (["IN_PROGRESS", "PREPARING", "SHIPPED"].includes(status)) return "info";
  return "neutral";
}

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const owner = await requireAdmin("ORDERS");
  const params = await searchParams;
  const query = (params.q || "").trim();
  const where: Prisma.OrderWhereInput = {};
  const storeWhere: Prisma.StoreOrderWhereInput = {};
  if (query) {
    where.orderNo = { contains: query };
    storeWhere.orderNo = { contains: query };
  }

  const [serviceOrders, storeOrders, serviceCounts, storeCounts, serviceTotal, storeTotal, testStoreTotal] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        orderNo: true,
        total: true,
        status: true,
        createdAt: true,
        customer: { select: { displayName: true, email: true } },
        provider: { select: { displayName: true, email: true } },
      },
    }),
    prisma.storeOrder.findMany({
      where: storeWhere,
      orderBy: { placedAt: "desc" },
      take: 40,
      select: {
        id: true,
        orderNo: true,
        total: true,
        goodsTotal: true,
        deliveryFee: true,
        status: true,
        placedAt: true,
        store: { select: { name: true, isTest: true } },
        customer: { select: { displayName: true, email: true } },
        _count: { select: { lines: true } },
      },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.storeOrder.groupBy({ by: ["status"], where: { store: { isTest: false } }, _count: { _all: true } }),
    prisma.order.count(),
    prisma.storeOrder.count({ where: { store: { isTest: false } } }),
    prisma.storeOrder.count({ where: { store: { isTest: true } } }),
  ]);

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث برقم الطلب">
      <PageTitle
        title="الطلبات"
        subtitle="طلبات الخدمات وطلبات المتاجر كما هي في قاعدة البيانات، بلا تقديرات."
      />

      <div className="gx-grid gx-grid-stats">
        <StatCard label="طلبات الخدمات" value={String(serviceTotal)} icon="receipt" />
        <StatCard
          label="طلبات المتاجر"
          value={String(storeTotal)}
          icon="store"
          note={testStoreTotal > 0 ? `و${testStoreTotal} طلب اختبار معروض ولا يُحسب` : undefined}
        />
        <StatCard
          label="بانتظار مراجعة الدفع"
          value={String(
            (serviceCounts.find((row) => row.status === "PAYMENT_REVIEW")?._count._all ?? 0) +
              (storeCounts.find((row) => row.status === "PENDING_PAYMENT")?._count._all ?? 0),
          )}
          icon="wallet"
          note="إيصالات تحتاج قراراً"
        />
      </div>

      <Card>
        <CardHead title="بحث" />
        <form action="/admin/orders" method="GET" style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "var(--s-3)" }}>
          <input
            name="q"
            defaultValue={query}
            placeholder="Order number"
            aria-label="Order number"
            style={{ flex: "1 1 220px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <button type="submit" className="gx-btn gx-btn-primary">عرض</button>
        </form>
      </Card>

      <Card>
        <CardHead title={`طلبات الخدمات (${serviceOrders.length})`} />
        {serviceOrders.length === 0 ? (
          <EmptyState icon="receipt" title="No service orders" body="أول طلب يُنشأ بين عميل ومزوّد خدمة يظهر هنا." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {serviceOrders.map((order) => (
              <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{order.orderNo}</strong>
                <Chip tone={tone(order.status)}>{SERVICE_STATUS[order.status] ?? order.status}</Chip>
                <span>{formatMoney(order.total)}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                  {order.customer.displayName} → {order.provider.displayName}
                </span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                  {formatDateTime(order.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title={`طلبات المتاجر (${storeOrders.length})`} />
        {storeOrders.length === 0 ? (
          <EmptyState icon="cart" title="لا طلبات متاجر" body="أول طلب من متجر نشط يظهر هنا بأسطره وحالته." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {storeOrders.map((order) => (
              <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{order.orderNo}</strong>
                <Chip tone={tone(order.status)}>{STORE_STATUS[order.status] ?? order.status}</Chip>
                {order.store.isTest ? <Chip tone="neutral">بيانات اختبار</Chip> : null}
                <span>{formatMoney(order.total)}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                  {order.store.name} · {order.customer.displayName} · {order._count.lines} سطر
                </span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                  {formatDateTime(order.placedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
