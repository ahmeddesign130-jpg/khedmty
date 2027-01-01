import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { PageTitle } from "@/components/ui/primitives";
import { AdminTable, type AdminColumn, type AdminRow } from "@/components/ui/admin-kit";
import { formatDateTimeLatin, formatMoney, formatNumber, startOfDay } from "@/lib/pos-time.mjs";
import { MerchantNoStore } from "@/components/merchant-no-store";

export const dynamic = "force-dynamic";
export const metadata = { title: "My store | Togarya", robots: { index: false, follow: false } };

const STATUS_LABEL: Record<string, string> = {
  AWAITING_DELIVERY: "Waiting for your delivery price",
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being prepared",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERY_REFUSED: "Delivery refused",
  RETURNED: "Returned to the store",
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
  return `${Math.round(hours / 24)} d`;
}

/**
 * A merchant's home.
 *
 * The same shape as the platform console: what the store is doing today in one
 * line, then what needs the merchant's own decision, then the orders as a table.
 */
export default async function MerchantHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, status: true },
  });
  if (!store) return <MerchantNoStore name={user.displayName} />;

  const today = startOfDay();
  const [orders, lowStock] = await Promise.all([
    prisma.storeOrder.findMany({
      where: { storeId: store.id },
      orderBy: { placedAt: "desc" },
      take: 60,
      select: {
        id: true,
        orderNo: true,
        status: true,
        total: true,
        placedAt: true,
        customer: { select: { displayName: true, email: true } },
        _count: { select: { lines: true } },
      },
    }),
    prisma.product.count({ where: { isActive: true, stockQuantity: { lte: 5 } } }),
  ]);

  const todays = orders.filter((order) => order.placedAt >= today);
  const salesToday = todays.filter((order) => order.status !== "CANCELLED").reduce((sum, order) => sum + order.total, 0);
  const awaitingPrice = orders.filter((order) => order.status === "AWAITING_DELIVERY");
  const awaitingPayment = orders.filter((order) => order.status === "PENDING_PAYMENT");
  const inDelivery = orders.filter((order) => ["PAID", "PREPARING", "SHIPPED", "OUT_FOR_DELIVERY"].includes(order.status));
  const refused = orders.filter((order) => order.status === "DELIVERY_REFUSED" || order.status === "RETURNED");

  const oldest = (list: typeof orders) =>
    list.reduce<Date | null>((earliest, order) => (!earliest || order.placedAt < earliest ? order.placedAt : earliest), null);

  const attention = [
    awaitingPrice.length > 0
      ? {
          title: `${formatNumber(awaitingPrice.length)} ${awaitingPrice.length === 1 ? "order is" : "orders are"} waiting for your delivery price`,
          meta: `Oldest waited ${waited(oldest(awaitingPrice))}. Nothing moves on it until you answer with a price.`,
          href: "/merchant/orders",
          action: "Price them",
          tone: "warn" as const,
        }
      : null,
    awaitingPayment.length > 0
      ? {
          title: `${formatNumber(awaitingPayment.length)} ${awaitingPayment.length === 1 ? "order is" : "orders are"} waiting for payment`,
          meta: `Oldest waited ${waited(oldest(awaitingPayment))}. Check the transfer, then confirm the order.`,
          href: "/merchant/orders",
          action: "Open them",
          tone: "warn" as const,
        }
      : null,
    refused.length > 0
      ? {
          title: `${formatNumber(refused.length)} ${refused.length === 1 ? "parcel is" : "parcels are"} back with you`,
          meta: "A customer refused the delivery. The goods are yours again; decide what happens to the order.",
          href: "/merchant/orders",
          action: "Take them back",
          tone: "danger" as const,
        }
      : null,
  ].filter(Boolean) as { title: string; meta: string; href: string; action: string; tone: "warn" | "danger" }[];

  const columns: AdminColumn[] = [
    { key: "orderNo", label: "Order", primary: true },
    { key: "customer", label: "Customer" },
    { key: "lines", label: "Lines", numeric: true },
    { key: "total", label: "Total", numeric: true },
    { key: "status", label: "Status" },
    { key: "placedAt", label: "Placed" },
  ];
  const rows: AdminRow[] = orders.map((order) => ({
    id: order.id,
    href: "/merchant/orders",
    cells: {
      orderNo: order.orderNo,
      customer: order.customer?.displayName || order.customer?.email || "Counter sale",
      lines: formatNumber(order._count.lines),
      total: formatMoney(order.total),
      status: STATUS_LABEL[order.status] ?? order.status,
      placedAt: formatDateTimeLatin(order.placedAt),
    },
    sort: {
      orderNo: order.orderNo,
      customer: order.customer?.displayName ?? "",
      lines: order._count.lines,
      total: order.total,
      status: order.status,
      placedAt: order.placedAt.getTime(),
    },
    search: [order.orderNo, order.customer?.displayName, order.customer?.email, order.status].filter(Boolean).join(" "),
  }));

  return (
    <main className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 900, margin: "0 auto", padding: "var(--s-4)" }}>
        <div className="gx-page-bar" style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", marginBottom: "var(--s-3)", flexWrap: "wrap" }}>
          <Link href="/merchant" className="merchant-brand" aria-label="Togarya for merchants">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={26} height={26} />
            <span>Togarya for merchants</span>
          </Link>
          <Link className="gx-link" href="/merchant/till" style={{ marginInlineStart: "auto" }}>
            <Icon name="wallet" size={16} /> Till
          </Link>
          <Link className="gx-link" href="/merchant/products">
            <Icon name="box" size={16} /> Products
          </Link>
        </div>

        <PageTitle title="My store" subtitle={`${store.name} · what your store is doing today`} />

        <div className="gx-strip">
          <div className="gx-strip-item">
            <span className="gx-strip-label">Sales today</span>
            <span className="gx-strip-value">{formatMoney(salesToday)}</span>
            <span className="gx-strip-delta">{`${formatNumber(todays.length)} orders`}</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">Awaiting payment</span>
            <span className="gx-strip-value">{formatNumber(awaitingPayment.length)}</span>
            <span className="gx-strip-delta">Nothing moves until this clears</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">In delivery</span>
            <span className="gx-strip-value">{formatNumber(inDelivery.length)}</span>
            <span className="gx-strip-delta">Paid, preparing or on the way</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">Stock running low</span>
            <span className="gx-strip-value">{formatNumber(lowStock)}</span>
            <span className="gx-strip-delta">At or below the alert level</span>
          </div>
        </div>

        <section className="gx-attn">
          <div className="gx-attn-head">
            <h2>Needs your attention</h2>
            <Link className="gx-link" href="/merchant/orders">
              All orders
            </Link>
          </div>
          {attention.length === 0 ? (
            <p className="gx-attn-empty">Nothing is waiting for you. Every order is priced, paid or on its way.</p>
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
          columns={columns}
          rows={rows}
          pageSize={8}
          searchPlaceholder="Order number or customer"
          empty="No order yet. The first one a customer places appears here."
          footNote={<Link className="gx-link" href="/merchant/orders">Open the orders</Link>}
        />
      </div>
    </main>
  );
}
