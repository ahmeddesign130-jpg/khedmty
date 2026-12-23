import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardHead, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "My orders | Togarya", robots: { index: false, follow: false } };

const STORE_STATUS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/**
 * A customer's own orders.
 *
 * Signed out, this goes to the normal sign-in and comes back here. The list is
 * the customer's own rows: a store order names its shop, and a service order
 * names what it is for. No cashier screen is reachable from this path.
 */
export default async function CustomerOrders() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/orders");

  const [storeOrders, serviceOrders] = await Promise.all([
    prisma.storeOrder.findMany({
      where: { customerId: user.id },
      orderBy: { placedAt: "desc" },
      take: 30,
      select: {
        id: true,
        orderNo: true,
        status: true,
        total: true,
        placedAt: true,
        store: { select: { name: true, slug: true } },
        _count: { select: { lines: true } },
      },
    }),
    prisma.order.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, orderNo: true, status: true, total: true, createdAt: true, provider: { select: { displayName: true } } },
    }),
  ]);

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 820, margin: "0 auto", padding: "var(--s-4)" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/" className="gx-brand" aria-label="Togarya">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>Togarya</span>
          </Link>
          <Link className="gx-link" href="/account" style={{ marginInlineStart: "auto" }}>My account</Link>
        </div>

        <PageTitle title="My orders" subtitle="Every order you placed with a store or a service provider, and where it stands." />

        <Card>
          <CardHead title={`Store orders (${storeOrders.length})`} />
          {storeOrders.length === 0 ? (
            <EmptyState icon="cart" title="No store orders" body="When you order from a store on Togarya, the order appears here with its status." action={<Link className="gx-btn gx-btn-primary" href="/">Browse stores</Link>} />
          ) : (
            <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
              {storeOrders.map((order) => (
                <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{order.orderNo}</strong>
                  <span>{order.store.name}</span>
                  <span>{STORE_STATUS[order.status] ?? order.status}</span>
                  <span>{formatMoney(order.total)}</span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>{formatDateTime(order.placedAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHead title={`Service orders (${serviceOrders.length})`} />
          {serviceOrders.length === 0 ? (
            <EmptyState icon="receipt" title="No service orders" body="Service requests you place with providers appear here." />
          ) : (
            <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
              {serviceOrders.map((order) => (
                <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{order.orderNo}</strong>
                  <span>{order.provider.displayName}</span>
                  <span>{formatMoney(order.total)}</span>
                  <Link className="gx-link" href={`/orders/${order.id}`}>Details</Link>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>{formatDateTime(order.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
