import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { PageTitle } from "@/components/ui/primitives";
import { AdminTable, type AdminColumn, type AdminRow } from "@/components/ui/admin-kit";
import { formatDateTimeLatin, formatMoney, formatNumber, startOfDay } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

const STORE_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PENDING_REVIEW: "Awaiting review",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  EXPIRED: "Ended",
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/** How long a thing has waited, in the words a person uses. */
function waited(since: Date | null | undefined): string {
  if (!since) return "";
  const minutes = Math.max(0, Math.round((Date.now() - new Date(since).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  return `${days} d`;
}

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const owner = await requireAdmin();
  const denied = (await searchParams).denied === "1";

  const today = startOfDay();
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  const [
    receiptsPending,
    oldestReceipt,
    storesByStatus,
    pendingReviewStores,
    oldestPendingStore,
    identitiesWaiting,
    oldestIdentity,
    complaintsOpen,
    oldestComplaint,
    ordersToday,
    ordersYesterday,
    users,
    newUsers,
    recentStoreOrders,
    recentStores,
  ] = await Promise.all([
    prisma.storePayment.count({ where: { status: "PENDING" } }),
    prisma.storePayment.findFirst({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.store.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.store.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.store.findFirst({ where: { status: "PENDING_REVIEW" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.store.count({ where: { idFrontPath: { not: null }, idVerifiedAt: null } }),
    prisma.store.findFirst({ where: { idFrontPath: { not: null }, idVerifiedAt: null }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.complaint.count({ where: { status: "OPEN" } }),
    prisma.complaint.findFirst({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    prisma.storeOrder.count({ where: { placedAt: { gte: today } } }),
    prisma.storeOrder.count({ where: { placedAt: { gte: yesterday, lt: today } } }),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
    prisma.storeOrder.findMany({
      orderBy: { placedAt: "desc" },
      take: 30,
      select: {
        id: true,
        orderNo: true,
        status: true,
        total: true,
        placedAt: true,
        store: { select: { name: true } },
        customer: { select: { displayName: true, email: true } },
      },
    }),
    prisma.store.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        subscriptionExpiresAt: true,
        idFrontPath: true,
        idVerifiedAt: true,
        owner: { select: { email: true } },
      },
    }),
  ]);

  const statusCount = (status: string) => storesByStatus.find((row) => row.status === status)?._count._all ?? 0;
  const activeStores = statusCount("ACTIVE");
  const orderDelta = ordersToday - ordersYesterday;

  const attention = [
    receiptsPending > 0
      ? {
          title: `${formatNumber(receiptsPending)} transfer ${receiptsPending === 1 ? "receipt" : "receipts"} waiting for review`,
          meta: `Oldest waited ${waited(oldestReceipt?.createdAt)}. Approving opens the store and sets the subscription end date.`,
          href: "/admin/payments",
          action: "Review the receipts",
          tone: "warn" as const,
        }
      : null,
    pendingReviewStores > 0
      ? {
          title: `${formatNumber(pendingReviewStores)} ${pendingReviewStores === 1 ? "store is" : "stores are"} waiting for approval`,
          meta: `Oldest waited ${waited(oldestPendingStore?.createdAt)}. Check the details, then open the store.`,
          href: "/admin/stores",
          action: "Open the stores",
          tone: "warn" as const,
        }
      : null,
    identitiesWaiting > 0
      ? {
          title: `${formatNumber(identitiesWaiting)} ${identitiesWaiting === 1 ? "identity is" : "identities are"} waiting to be checked`,
          meta: `Oldest waited ${waited(oldestIdentity?.createdAt)}. Open both sides of the ID, then give the badge.`,
          href: "/admin/identity",
          action: "Check the identities",
          tone: "warn" as const,
        }
      : null,
    complaintsOpen > 0
      ? {
          title: `${formatNumber(complaintsOpen)} ${complaintsOpen === 1 ? "complaint is" : "complaints are"} open`,
          meta: `Oldest waited ${waited(oldestComplaint?.createdAt)}. Read it, then decide and write the note.`,
          href: "/admin/complaints",
          action: "Open the complaints",
          tone: "danger" as const,
        }
      : null,
  ].filter(Boolean) as { title: string; meta: string; href: string; action: string; tone: "warn" | "danger" }[];

  const orderColumns: AdminColumn[] = [
    { key: "orderNo", label: "Order", primary: true },
    { key: "store", label: "Store" },
    { key: "customer", label: "Customer" },
    { key: "total", label: "Total", numeric: true },
    { key: "status", label: "Status" },
    { key: "placedAt", label: "Placed" },
  ];
  const orderRows: AdminRow[] = recentStoreOrders.map((order) => ({
    id: order.id,
    cells: {
      orderNo: order.orderNo,
      store: order.store?.name ?? "—",
      customer: order.customer?.displayName || order.customer?.email || "Counter sale",
      total: formatMoney(order.total),
      status: ORDER_STATUS_LABEL[order.status] ?? order.status,
      placedAt: formatDateTimeLatin(order.placedAt),
    },
    sort: { orderNo: order.orderNo, store: order.store?.name ?? "", total: order.total, status: order.status, placedAt: order.placedAt.getTime() },
    search: [order.orderNo, order.store?.name, order.customer?.displayName, order.customer?.email, order.status].filter(Boolean).join(" "),
  }));

  const storeColumns: AdminColumn[] = [
    { key: "name", label: "Store", primary: true },
    { key: "owner", label: "Owner" },
    { key: "status", label: "Status" },
    { key: "identity", label: "Identity" },
    { key: "ends", label: "Subscription ends" },
  ];
  const storeRows: AdminRow[] = recentStores.map((store) => ({
    id: store.id,
    cells: {
      name: store.name,
      owner: store.owner?.email ?? "—",
      status: STORE_STATUS_LABEL[store.status] ?? store.status,
      identity: store.idVerifiedAt ? "Verified" : store.idFrontPath ? "Waiting" : "Not uploaded",
      ends: store.subscriptionExpiresAt ? formatDateTimeLatin(store.subscriptionExpiresAt) : "—",
    },
    sort: {
      name: store.name,
      owner: store.owner?.email ?? "",
      status: store.status,
      identity: store.idVerifiedAt ? 2 : store.idFrontPath ? 1 : 0,
      ends: store.subscriptionExpiresAt?.getTime() ?? 0,
    },
    search: [store.name, store.owner?.email, store.status].filter(Boolean).join(" "),
  }));

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Admin console" subtitle="The platform as it stands right now, not an estimate." />

      {denied && (
        <div role="alert" style={{ marginBottom: "var(--s-3)", padding: "var(--s-3)", borderRadius: 12, border: "1px solid #f5c2c0", background: "#fdf3f2", color: "#8a1c14", fontWeight: 700 }}>
          You do not have access to that screen. Ask the platform owner for the permission if you need it.
        </div>
      )}

      <div className="gx-strip">
        <div className="gx-strip-item">
          <span className="gx-strip-label">Orders today</span>
          <span className="gx-strip-value">{formatNumber(ordersToday)}</span>
          <span className="gx-strip-delta" data-up={orderDelta > 0 ? "true" : undefined} data-down={orderDelta < 0 ? "true" : undefined}>
            {orderDelta === 0 ? "Same as yesterday" : `${orderDelta > 0 ? "+" : ""}${formatNumber(orderDelta)} on yesterday`}
          </span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Active stores</span>
          <span className="gx-strip-value">{formatNumber(activeStores)}</span>
          <span className="gx-strip-delta">{`${formatNumber(statusCount("SUSPENDED"))} suspended`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Waiting for review</span>
          <span className="gx-strip-value">{formatNumber(pendingReviewStores)}</span>
          <span className="gx-strip-delta">{`${formatNumber(receiptsPending)} receipts`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Complaints open</span>
          <span className="gx-strip-value">{formatNumber(complaintsOpen)}</span>
          <span className="gx-strip-delta">{`${formatNumber(identitiesWaiting)} identities waiting`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Accounts</span>
          <span className="gx-strip-value">{formatNumber(users)}</span>
          <span className="gx-strip-delta">{`${formatNumber(newUsers)} new in 7 days`}</span>
        </div>
      </div>

      <section className="gx-attn">
        <div className="gx-attn-head">
          <h2>Needs your attention</h2>
          <Link className="gx-link" href="/admin/orders">
            All orders
          </Link>
        </div>
        {attention.length === 0 ? (
          <p className="gx-attn-empty">Nothing is waiting for you. Every receipt, store, identity and complaint is settled.</p>
        ) : (
          attention.map((item) => (
            <div className="gx-attn-row" key={item.title}>
              <span className="gx-attn-dot" data-tone={item.tone} aria-hidden="true" />
              <span className="gx-attn-body">
                <span className="gx-attn-title">{item.title}</span>
                <br />
                <span className="gx-attn-meta">{item.meta}</span>
              </span>
              <span className="gx-attn-act">
                <Link className="gx-link" href={item.href}>
                  {item.action}
                </Link>
              </span>
            </div>
          ))
        )}
      </section>

      <h2 className="gx-section-title">Latest orders</h2>
      <AdminTable
        columns={orderColumns}
        rows={orderRows}
        pageSize={6}
        searchPlaceholder="Order number, store or customer"
        empty="No order has been placed yet. The first one appears here the moment it is made."
        footNote={<Link className="gx-link" href="/admin/orders">Open all orders</Link>}
      />

      <h2 className="gx-section-title">Stores</h2>
      <AdminTable
        columns={storeColumns}
        rows={storeRows}
        pageSize={6}
        searchPlaceholder="Store or owner"
        empty="No store has registered yet."
        footNote={<Link className="gx-link" href="/admin/stores">Open the stores</Link>}
      />
    </Shell>
  );
}
