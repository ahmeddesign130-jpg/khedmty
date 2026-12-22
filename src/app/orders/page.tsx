import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardHead, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "طلباتي | تجاري", robots: { index: false, follow: false } };

const STORE_STATUS: Record<string, string> = {
  PENDING_PAYMENT: "بانتظار الدفع",
  PAID: "مدفوع",
  PREPARING: "قيد التجهيز",
  SHIPPED: "تم الشحن",
  DELIVERED: "تم التسليم",
  CANCELLED: "ملغي",
  REFUNDED: "مسترد",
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
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 820, margin: "0 auto", padding: "var(--s-4)" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/" className="gx-brand" aria-label="تجاري">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>تجاري</span>
          </Link>
          <Link className="gx-link" href="/account" style={{ marginInlineStart: "auto" }}>حسابي</Link>
        </div>

        <PageTitle title="طلباتي" subtitle="كل طلب طلبته من متجر أو من مزوّد خدمة، وحالته الآن." />

        <Card>
          <CardHead title={`طلبات المتاجر (${storeOrders.length})`} />
          {storeOrders.length === 0 ? (
            <EmptyState icon="cart" title="لا طلبات من متاجر" body="عندما تطلب من متجر على تجاري يظهر الطلب هنا بحالته." action={<Link className="gx-btn gx-btn-primary" href="/">تصفح المتاجر</Link>} />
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
          <CardHead title={`طلبات الخدمات (${serviceOrders.length})`} />
          {serviceOrders.length === 0 ? (
            <EmptyState icon="receipt" title="لا طلبات خدمات" body="طلبات الخدمات التي تطلبها من مزوّدي الخدمة تظهر هنا." />
          ) : (
            <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
              {serviceOrders.map((order) => (
                <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{order.orderNo}</strong>
                  <span>{order.provider.displayName}</span>
                  <span>{formatMoney(order.total)}</span>
                  <Link className="gx-link" href={`/orders/${order.id}`}>التفاصيل</Link>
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
