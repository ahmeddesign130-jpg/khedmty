import DeliveryQuoteForm from "./DeliveryQuoteForm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin, formatMoney, formatNumber, startOfDay } from "@/lib/pos-time.mjs";
import StoreLink from "@/components/store-link";
import OrderActions from "./OrderActions";
import { MerchantNoStore } from "@/components/merchant-no-store";
import { dispatchOrder } from "./dispatch";

export const dynamic = "force-dynamic";
export const metadata = { title: "My store orders | Togarya", robots: { index: false, follow: false } };

const LABEL: Record<string, string> = {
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

/** A merchant's own orders, with the lines and the address the customer gave. */
export default async function MerchantOrders() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, governorates: { where: { isActive: true }, select: { governorate: { select: { id: true, nameAr: true } } } } },
  });
  if (!store) return <MerchantNoStore name={user.displayName} />;

  const orders = await prisma.storeOrder.findMany({
    where: { storeId: store.id },
    orderBy: { placedAt: "desc" },
    take: 40,
    select: {
      id: true,
      orderNo: true,
      status: true,
      paymentMethod: true,
      total: true,
      deliveryFee: true,
      addressText: true,
      customerPhone: true,
      customerNote: true,
      placedAt: true,
      customer: { select: { displayName: true } },
      dispatch: { select: { id: true, mandebId: true, mandebAcceptedAt: true, handedAt: true, deliveredAt: true } },
      lines: { select: { id: true, nameSnapshot: true, unitSnapshot: true, quantity: true, unitPrice: true, lineTotal: true } },
    },
  });

  const today = startOfDay();
  const todays = orders.filter((order) => order.placedAt >= today).length;
  const awaitingPayment = orders.filter((order) => order.status === "PENDING_PAYMENT").length;
  const inDelivery = orders.filter((order) => ["PAID", "PREPARING", "SHIPPED", "OUT_FOR_DELIVERY"].includes(order.status)).length;
  const delivered = orders.filter((order) => order.status === "DELIVERED").length;

  return (
    <main className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 900, margin: "0 auto", padding: "var(--s-4)" }}>
        <div className="gx-page-bar" style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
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

        <PageTitle title="My store orders" subtitle={`${store.name} · every order here belongs to your store`} />

        <div className="gx-strip">
          <div className="gx-strip-item">
            <span className="gx-strip-label">Orders today</span>
            <span className="gx-strip-value">{formatNumber(todays)}</span>
            <span className="gx-strip-delta">{`${formatNumber(orders.length)} in the last 40`}</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">Awaiting payment</span>
            <span className="gx-strip-value">{formatNumber(awaitingPayment)}</span>
            <span className="gx-strip-delta">Nothing moves until this clears</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">In delivery</span>
            <span className="gx-strip-value">{formatNumber(inDelivery)}</span>
            <span className="gx-strip-delta">Paid, preparing or on the way</span>
          </div>
          <div className="gx-strip-item">
            <span className="gx-strip-label">Delivered</span>
            <span className="gx-strip-value">{formatNumber(delivered)}</span>
            <span className="gx-strip-delta">Handed to the customer</span>
          </div>
        </div>

        <Card>
          <CardHead title={`Orders (${orders.length})`} />
          {orders.length === 0 ? (
            <EmptyState
              icon="cart"
              title="No orders yet"
              body="The first order a customer places in your store appears here with its details and address; move it from paid to preparing, then shipped, then delivered."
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
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{order.customer?.displayName ?? "Counter sale"}</span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                      {formatDateTimeLatin(order.placedAt)}
                    </span>
                  </div>
                  <ul style={{ margin: 0, paddingInlineStart: "1.2em", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                    {order.lines.map((line) => (
                      <li key={line.id}>
                        {line.nameSnapshot} · {line.quantity} × {formatMoney(line.unitPrice)} = {formatMoney(line.lineTotal)}
                      </li>
                    ))}
                  </ul>
                  {order.addressText ? <div style={{ fontSize: "var(--text-sm)" }}>Address: {order.addressText}</div> : null}
                  {order.customerPhone ? (
                    <div style={{ fontSize: "var(--text-sm)", direction: "ltr", textAlign: "right" }}>
                      <a className="gx-link" href={`tel:${order.customerPhone}`}>
                        {order.customerPhone}
                      </a>
                    </div>
                  ) : null}
                  {order.customerNote ? <div style={{ fontSize: "var(--text-sm)" }}>Customer note: {order.customerNote}</div> : null}
                  {order.status === "AWAITING_DELIVERY" ? <DeliveryQuoteForm orderId={order.id} quoted={order.deliveryFee} /> : null}
                  <OrderActions orderId={order.id} status={order.status} paymentMethod={order.paymentMethod} />
                  {(order.status === "PAID" || order.status === "PREPARING") && (!order.dispatch || (!order.dispatch.mandebId && !order.dispatch.mandebAcceptedAt)) ? (
                    <form action={dispatchOrder} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap", marginTop: "var(--s-2)" }}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
                        Governorate
                        <select name="governorate" className="gx-input" style={{ marginInlineStart: 6 }} required>
                          {store.governorates.map((area) => (
                            <option key={area.governorate.id} value={area.governorate.id}>{area.governorate.nameAr}</option>
                          ))}
                        </select>
                      </label>
                      <button className="gx-btn gx-btn-primary" type="submit" disabled={store.governorates.length === 0}>
                        Send it to a مندوب
                      </button>
                      {store.governorates.length === 0 ? (
                        <span style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
                          Choose your delivery areas first.
                        </span>
                      ) : null}
                    </form>
                  ) : null}
                  {order.dispatch ? (
                    <div style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>
                      In the delivery chain{order.dispatch.mandebAcceptedAt ? " · a مندوب took it" : " · waiting for a مندوب to accept"}
                      {order.dispatch.handedAt ? " · handed to the دليفري" : ""}
                      {order.dispatch.deliveredAt ? " · delivered to the customer" : ""}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
