import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { PageTitle } from "@/components/ui/primitives";
import { AdminTable, type AdminColumn, type AdminRow } from "@/components/ui/admin-kit";
import { formatDateTimeLatin, formatMoney, formatNumber } from "@/lib/pos-time.mjs";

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

  const storeColumns: AdminColumn[] = [
    { key: "orderNo", label: "Order", primary: true },
    { key: "store", label: "Store" },
    { key: "customer", label: "Customer" },
    { key: "lines", label: "Lines", numeric: true },
    { key: "total", label: "Total", numeric: true },
    { key: "status", label: "Status" },
    { key: "placedAt", label: "Placed" },
  ];
  const storeRows: AdminRow[] = storeOrders.map((order) => ({
    id: order.id,
    cells: {
      orderNo: order.orderNo,
      store: order.store.name,
      customer: order.customer?.displayName || order.customer?.email || "Counter sale",
      lines: formatNumber(order._count.lines),
      total: formatMoney(order.total),
      status: STORE_STATUS[order.status] ?? order.status,
      placedAt: formatDateTimeLatin(order.placedAt),
    },
    sort: {
      orderNo: order.orderNo,
      store: order.store.name,
      customer: order.customer?.displayName ?? "",
      lines: order._count.lines,
      total: order.total,
      status: order.status,
      placedAt: order.placedAt.getTime(),
      test: order.store.isTest ? "1" : "0",
    },
    search: [order.orderNo, order.store.name, order.customer?.displayName, order.customer?.email].filter(Boolean).join(" "),
  }));

  const serviceColumns: AdminColumn[] = [
    { key: "orderNo", label: "Order", primary: true },
    { key: "customer", label: "Customer" },
    { key: "provider", label: "Provider" },
    { key: "total", label: "Total", numeric: true },
    { key: "status", label: "Status" },
    { key: "createdAt", label: "Placed" },
  ];
  const serviceRows: AdminRow[] = serviceOrders.map((order) => ({
    id: order.id,
    cells: {
      orderNo: order.orderNo,
      customer: order.customer?.displayName || order.customer?.email || "—",
      provider: order.provider?.displayName || order.provider?.email || "—",
      total: formatMoney(order.total),
      status: SERVICE_STATUS[order.status] ?? order.status,
      createdAt: formatDateTimeLatin(order.createdAt),
    },
    sort: {
      orderNo: order.orderNo,
      customer: order.customer?.displayName ?? "",
      provider: order.provider?.displayName ?? "",
      total: order.total,
      status: order.status,
      createdAt: order.createdAt.getTime(),
    },
    search: [order.orderNo, order.customer?.displayName, order.customer?.email, order.provider?.displayName].filter(Boolean).join(" "),
  }));

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search by order number">
      <PageTitle
        title="Orders"
        subtitle="Service and store orders exactly as they are in the database, with no estimates."
      />

      <div className="gx-strip">
        <div className="gx-strip-item">
          <span className="gx-strip-label">Store orders</span>
          <span className="gx-strip-value">{formatNumber(storeTotal)}</span>
          <span className="gx-strip-delta">{`${formatNumber(testStoreTotal)} from test stores`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Service orders</span>
          <span className="gx-strip-value">{formatNumber(serviceTotal)}</span>
          <span className="gx-strip-delta">Between a customer and a provider</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Awaiting payment review</span>
          <span className="gx-strip-value">
            {formatNumber(
              (serviceCounts.find((row) => row.status === "PAYMENT_REVIEW")?._count._all ?? 0) +
                (storeCounts.find((row) => row.status === "PENDING_PAYMENT")?._count._all ?? 0),
            )}
          </span>
          <span className="gx-strip-delta">Receipts needing a decision</span>
        </div>
      </div>

      <h2 className="gx-section-title">Store orders</h2>
      <AdminTable
        columns={storeColumns}
        rows={storeRows}
        pageSize={10}
        searchPlaceholder="Order number, store or customer"
        empty="No store order yet. The first one from an active store appears here."
        filters={[
          { key: "status", label: "All statuses", options: Object.entries(STORE_STATUS).map(([value, label]) => ({ value, label })) },
          { key: "test", label: "Real and test", options: [{ value: "1", label: "Test data only" }, { value: "0", label: "Real orders only" }] },
        ]}
        footNote={`${formatNumber(storeTotal)} real orders and ${`${formatNumber(testStoreTotal)} from test stores`}`}
      />

      <h2 className="gx-section-title">Service orders</h2>
      <AdminTable
        columns={serviceColumns}
        rows={serviceRows}
        pageSize={10}
        searchPlaceholder="Order number, customer or provider"
        empty="No service order yet. The first one between a customer and a provider appears here."
        filters={[{ key: "status", label: "All statuses", options: Object.entries(SERVICE_STATUS).map(([value, label]) => ({ value, label })) }]}
        footNote={`${formatNumber(serviceTotal)} service orders in total`}
      />
    </Shell>
  );
}
