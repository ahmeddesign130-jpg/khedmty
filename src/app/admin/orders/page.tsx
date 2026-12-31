import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Card, CardHead, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";
import { formatDateTimeLatin, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* Every order on the platform, both kinds: a service order between a customer
   and a service provider, and a store order between a customer and a shop. The
   page is read-only on purpose — an order's state moves through the workflow
   that owns it, not from a list — and the counts are the real rows. */

const SERVICE_STATUS: Record<string, string> = {
  WAITING_PROVIDER_ACCEPTANCE: "Awaiting provider approval",
  PENDING_PAYMENT: "Awaiting payment",
  PAYMENT_REVIEW: "Payment review",
  PAID: "Paid",
  IN_PROGRESS: "In progress",
  DELIVERED: "Delivered",
  DELIVERY_REVIEW: "Delivery review",
  REVISION_REQUESTED: "Revision requested",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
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
  if (["IN_PROGRESS", "PREPARING", "SHIPPED", "OUT_FOR_DELIVERY"].includes(status)) return "info";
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
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search by order number">
      <PageTitle
        title="Orders"
        subtitle="Service and store orders exactly as they are in the database, with no estimates."
      />

      <div className="gx-grid gx-grid-stats">
        <StatCard label="Service orders" value={String(serviceTotal)} icon="receipt" />
        <StatCard
          label="Store orders"
          value={String(storeTotal)}
          icon="store"
          note={testStoreTotal > 0 ? `and ${testStoreTotal} test orders shown but not counted` : undefined}
        />
        <StatCard
          label="Awaiting payment review"
          value={String(
            (serviceCounts.find((row) => row.status === "PAYMENT_REVIEW")?._count._all ?? 0) +
              (storeCounts.find((row) => row.status === "PENDING_PAYMENT")?._count._all ?? 0),
          )}
          icon="wallet"
          note="Receipts needing a decision"
        />
      </div>

      <Card>
        <CardHead title="Search" />
        <form action="/admin/orders" method="GET" style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "var(--s-3)" }}>
          <input
            name="q"
            defaultValue={query}
            placeholder="Order number"
            aria-label="Order number"
            style={{ flex: "1 1 220px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <button type="submit" className="gx-btn gx-btn-primary">View</button>
        </form>
      </Card>

      <Card>
        <CardHead title={`Service orders (${serviceOrders.length})`} />
        {serviceOrders.length === 0 ? (
          <EmptyState icon="receipt" title="No service orders" body="The first order between a customer and a provider appears here." />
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
                  {formatDateTimeLatin(order.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title={`Store orders (${storeOrders.length})`} />
        {storeOrders.length === 0 ? (
          <EmptyState icon="cart" title="No store orders" body="The first order from an active store appears here with its lines and status." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {storeOrders.map((order) => (
              <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{order.orderNo}</strong>
                <Chip tone={tone(order.status)}>{STORE_STATUS[order.status] ?? order.status}</Chip>
                {order.store.isTest ? <Chip tone="neutral">Test data</Chip> : null}
                <span>{formatMoney(order.total)}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                  {order.store.name} · {order.customer?.displayName ?? "Counter sale"} · {order._count.lines} lines
                </span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                  {formatDateTimeLatin(order.placedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
