import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";
import StoreLink from "@/components/store-link";
import OrderActions from "./OrderActions";
import { MerchantNoStore } from "@/components/merchant-no-store";

export const dynamic = "force-dynamic";
export const metadata = { title: "طلبات متجري | تجاري", robots: { index: false, follow: false } };

const LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PREPARING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/** A merchant's own orders, with the lines and the address the customer gave. */
export default async function MerchantOrders() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true, name: true } });
  if (!store) return <MerchantNoStore name={user.displayName} />;

  const orders = await prisma.storeOrder.findMany({
    where: { storeId: store.id },
    orderBy: { placedAt: "desc" },
    take: 40,
    select: {
      id: true,
      orderNo: true,
      status: true,
      total: true,
      deliveryFee: true,
      addressText: true,
      customerPhone: true,
      customerNote: true,
      placedAt: true,
      customer: { select: { displayName: true } },
      lines: { select: { id: true, nameSnapshot: true, unitSnapshot: true, quantity: true, unitPrice: true, lineTotal: true } },
    },
  });

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 900, margin: "0 auto", padding: "var(--s-4)" }}>
        <div className="gx-page-bar" style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={26} height={26} />
            <span>Togarya for merchants</span>
          </Link>
          <Link className="gx-link" href="/merchant/products" style={{ marginInlineStart: "auto" }}>
            <Icon name="box" size={16} /> المنتجات
          </Link>
        </div>

        <PageTitle title="طلبات متجري" subtitle={`${store.name} · كل طلب هنا يخص متجرك وحده.`} />

        <Card>
          <CardHead title={`الطلبات (${orders.length})`} />
          {orders.length === 0 ? (
            <EmptyState
              icon="cart"
              title="لا طلبات بعد"
              body="أول طلب يضعه عميل في متجرك يظهر هنا بالتفاصيل والعنوان، وتحرّكه من مدفوع إلى تجهيز ثم شحن ثم تسليم."
            />
          ) : (
            <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
              {orders.map((order) => (
                <div key={order.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{order.orderNo}</strong>
                    <span className={`gx-chip ${order.status === "DELIVERED" ? "gx-chip-ok" : order.status === "CANCELLED" ? "gx-chip-danger" : "gx-chip-warn"}`}>
                      {LABEL[order.status] ?? order.status}
                    </span>
                    <span>{formatMoney(order.total)}</span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{order.customer.displayName}</span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                      {formatDateTime(order.placedAt)}
                    </span>
                  </div>
                  <ul style={{ margin: 0, paddingInlineStart: "1.2em", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                    {order.lines.map((line) => (
                      <li key={line.id}>
                        {line.nameSnapshot} · {line.quantity} × {formatMoney(line.unitPrice)} = {formatMoney(line.lineTotal)}
                      </li>
                    ))}
                  </ul>
                  {order.addressText ? <div style={{ fontSize: "var(--text-sm)" }}>العنوان: {order.addressText}</div> : null}
                  {order.customerPhone ? (
                    <div style={{ fontSize: "var(--text-sm)", direction: "ltr", textAlign: "right" }}>
                      <a className="gx-link" href={`tel:${order.customerPhone}`}>
                        {order.customerPhone}
                      </a>
                    </div>
                  ) : null}
                  {order.customerNote ? <div style={{ fontSize: "var(--text-sm)" }}>ملاحظة العميل: {order.customerNote}</div> : null}
                  <OrderActions orderId={order.id} status={order.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
