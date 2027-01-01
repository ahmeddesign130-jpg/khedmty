import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/pos-time.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Card, Chip, PageTitle } from "@/components/ui/primitives";
import { ShareTracking } from "@/components/share-tracking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order | Togarya",
  robots: { index: false, follow: false },
};

/**
 * One order, as its customer sees it: the number to quote, what was ordered, what
 * it cost and where it is going. Nobody else can open it, and an order that is not
 * yours answers exactly like an order that does not exist.
 */

const STATUS_LABEL: Record<string, string> = {
  AWAITING_DELIVERY: "Waiting for the delivery quote",
  PENDING_PAYMENT: "Awaiting confirmation",
  PAID: "Paid",
  PREPARING: "Confirmed - being prepared",
  SHIPPED: "On the way",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERY_REFUSED: "Delivery refused",
  RETURNED: "Returned to the store",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Returned",
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user) redirect(`/login?next=/orders/${id}`);

  const { placed } = await searchParams;

  const order = await prisma.storeOrder.findFirst({
    where: { id, customerId: user.id },
    select: {
      id: true,
      orderNo: true,
      status: true,
      goodsTotal: true,
      deliveryFee: true,
      paymentMethod: true,
      total: true,
      addressText: true,
      customerPhone: true,
      customerNote: true,
      placedAt: true,
      store: { select: { name: true, slug: true } },
      lines: { select: { id: true, nameSnapshot: true, unitSnapshot: true, unitPrice: true, quantity: true, lineTotal: true } },
      dispatch: {
        select: {
          governorate: true,
          mandebOfferedAt: true,
          mandebAcceptedAt: true,
          mandebRejectedAt: true,
          mandebTakenAt: true,
          deliveryOfferedAt: true,
          deliveryAcceptedAt: true,
          deliveryTakenAt: true,
          handedAt: true,
          deliveredAt: true,
          refusedAt: true,
        },
      },
    },
  });
  if (!order) notFound();

  // How far along the four visible steps this order is. Nothing here guesses:
  // every step is a status somebody set.
  // The dispatch record moves the bar too. The order's own status stops at PAID
  // once the store has the money, so without this a delivered order still read
  // "Ordered" on the one screen the customer looks at.
  const dispatch = order.dispatch;
  const doneSteps =
    order.status === "DELIVERED" || dispatch?.deliveredAt
      ? 4
      : order.status === "OUT_FOR_DELIVERY" || dispatch?.deliveryTakenAt
        ? 3
        : order.status === "SHIPPED" || dispatch?.handedAt || dispatch?.mandebTakenAt
          ? 2
          : order.status === "PAID" || order.status === "PREPARING"
            ? 1
            : 0;

  // Every moment below is a record somebody's press wrote. Nothing here is
  // estimated, and nothing claims to know where the courier is right now: the
  // site has no live position to show, so it says what it does know, the area
  // the order was sent to, and when it last moved.
  const moments: { label: string; at: Date | null }[] = dispatch
    ? [
        { label: "Offered to a مندوب", at: dispatch.mandebOfferedAt },
        { label: "A مندوب accepted it", at: dispatch.mandebAcceptedAt },
        { label: "A مندوب rejected it and it went back to the pool", at: dispatch.mandebRejectedAt },
        { label: "The مندوب picked it up", at: dispatch.mandebTakenAt },
        { label: "Handed to the دليفري", at: dispatch.handedAt },
        { label: "The دليفري picked it up", at: dispatch.deliveryTakenAt },
        { label: "Delivered", at: dispatch.deliveredAt },
        { label: "The customer refused it at the door", at: dispatch.refusedAt },
      ].filter((moment) => moment.at)
    : [];
  const lastMoment = moments.reduce<Date | null>((latest, moment) => (!latest || (moment.at && moment.at > latest) ? moment.at : latest), null);

  // A 24-hour clock with Western digits, because this page is left-to-right and
  // the Arabic date format came out unreadable inside it ("31ص 8:57 ،2026/12/").
  const shopTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  function at(date: Date) {
    return shopTime.format(date).replace(",", "");
  }

  function ago(from: Date) {
    const minutes = Math.max(0, Math.round((Date.now() - from.getTime()) / 60000));
    if (minutes < 1) return "less than a minute";
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;
    const days = Math.round(hours / 24);
    return `${days} day${days === 1 ? "" : "s"}`;
  }

  return (
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="Search products or stores" searchLabel="Search the marketplace" />

      <main className="gx-public-main">
        <PageTitle
          title={placed ? "Order received" : `Order ${order.orderNo}`}
          subtitle={placed ? `Order number ${order.orderNo} · ${order.store.name} will contact you to confirm the delivery.` : order.store.name}
          action={
            <Link className="gx-link" href="/orders">
              All my orders
            </Link>
          }
        />

        {/* The four steps the customer sees. Each one is reached by the party who
            does the work pressing it, never by a timer: the store marks it shipped
            when it leaves, the courier marks it out for delivery when he has it,
            and it is delivered when the customer has it. */}
        {order.status === "CANCELLED" || order.status === "REFUNDED" ? (
          <Card as="section">
            <div style={{ padding: "var(--s-3)" }}>
              <Chip tone="danger">{order.status === "CANCELLED" ? "Cancelled" : "Returned"}</Chip>
              <p style={{ marginTop: "var(--s-2)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                {order.status === "CANCELLED"
                  ? "This order was cancelled. Nothing is on its way."
                  : "This order was returned. The store has it back."}
              </p>
            </div>
          </Card>
        ) : (
          <Card as="section">
            <div style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-3)" }}>
              <ol
                aria-label="Order progress"
                style={{ display: "flex", alignItems: "flex-start", gap: 0, listStyle: "none", margin: 0, padding: 0 }}
              >
                {[
                  { key: "ordered", label: "Ordered" },
                  { key: "shipped", label: "Shipped" },
                  { key: "out", label: "Out for delivery" },
                  { key: "delivered", label: "Delivered" },
                ].map((step, index) => {
                  const reached = index < doneSteps;
                  const current = index === doneSteps;
                  return (
                    <li key={step.key} style={{ flex: 1, textAlign: "center", position: "relative" }}>
                      <span
                        aria-hidden="true"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 28,
                          height: 28,
                          borderRadius: 999,
                          fontWeight: 800,
                          fontSize: 13,
                          background: reached ? "var(--accent-ink, #14213d)" : "#fff",
                          color: reached ? "#fff" : "var(--ink-muted)",
                          border: reached ? "2px solid var(--accent-ink, #14213d)" : "2px solid var(--line-soft, #cbd5e1)",
                          position: "relative",
                          zIndex: 1,
                        }}
                      >
                        {reached ? "✓" : index + 1}
                      </span>
                      {index < 3 ? (
                        <span
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            top: 13,
                            insetInlineStart: "50%",
                            width: "100%",
                            height: 2,
                            background: index < doneSteps - 1 ? "var(--accent-ink, #14213d)" : "var(--line-soft, #cbd5e1)",
                            zIndex: 0,
                          }}
                        />
                      ) : null}
                      <span
                        style={{
                          display: "block",
                          marginTop: 6,
                          fontSize: "var(--text-xs)",
                          fontWeight: current ? 800 : 600,
                          color: reached || current ? "var(--ink)" : "var(--ink-muted)",
                        }}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                <ShareTracking title={`Order ${order.orderNo}`} url={`/orders/${order.id}`} />
              </div>
            </div>
          </Card>
        )}

        {dispatch ? (
          <Card as="section">
            <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
              <strong>Where is my order</strong>
              <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                {dispatch.deliveredAt
                  ? `Delivered on ${at(dispatch.deliveredAt)}.`
                  : lastMoment
                    ? `Last update ${ago(lastMoment)} ago.`
                    : "The store has not sent it out yet."}
              </p>
              {moments.length ? (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
                  {moments.map((moment) => (
                    <li key={moment.label} style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-2)", fontSize: "var(--text-sm)" }}>
                      <span>{moment.label}</span>
                      <span style={{ color: "var(--ink-muted)", whiteSpace: "nowrap" }}>{at(moment.at!)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                {dispatch.governorate
                  ? `The order is being carried in ${dispatch.governorate}. The courier's position is not tracked live, so this is the area, not a moving dot.`
                  : "The courier's position is not tracked live."}
              </p>
            </div>
          </Card>
        ) : null}

        <Card as="section">
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
              <Chip tone={order.status === "CANCELLED" ? "danger" : order.status === "DELIVERED" ? "ok" : "warn"}>
                {STATUS_LABEL[order.status] ?? order.status}
              </Chip>
              <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(order.placedAt)}</span>
              <span style={{ marginInlineStart: "auto", fontWeight: 800 }}>{order.total} EGP</span>
            </div>

            {order.lines.map((line) => (
              <div key={line.id} style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-2)", fontSize: "var(--text-sm)", borderTop: "1px solid var(--line-soft)", paddingTop: "var(--s-2)" }}>
                <span>
                  {line.nameSnapshot} × {line.quantity} <span style={{ color: "var(--ink-muted)" }}>({line.unitSnapshot})</span>
                </span>
                <span style={{ fontWeight: 700 }}>{line.lineTotal} EGP</span>
              </div>
            ))}

            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--line-soft)", paddingTop: "var(--s-2)" }}>
              <span style={{ color: "var(--ink-muted)" }}>Items total</span>
              <span>{order.goodsTotal} EGP</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-muted)" }}>Payment</span>
              <span>{order.paymentMethod === "CASH" ? "Cash on delivery" : order.paymentMethod.replace(/_/g, " ")}</span>
              <span style={{ color: "var(--ink-muted)" }}>Delivery</span>
              <span>{order.deliveryFee === null ? "Waiting for the store to quote it" : `${order.deliveryFee} EGP`}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
              <span>Total</span>
              <span>{order.total} EGP</span>
            </div>

            <div style={{ borderTop: "1px solid var(--line-soft)", paddingTop: "var(--s-2)", display: "grid", gap: 4 }}>
              <span style={{ fontSize: "var(--text-sm)" }}>
                <strong>Deliver to:</strong> {order.addressText || "—"}
              </span>
              {order.customerPhone ? (
                <span style={{ fontSize: "var(--text-sm)", direction: "ltr", textAlign: "right" }}>
                  <strong>Phone:</strong> {order.customerPhone}
                </span>
              ) : null}
              {order.customerNote ? (
                <span style={{ fontSize: "var(--text-sm)" }}>
                  <strong>Note:</strong> {order.customerNote}
                </span>
              ) : null}
            </div>

            <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", marginTop: "var(--s-2)" }}>
              <Link className="gx-btn gx-btn-secondary" href={`/store/${encodeURIComponent(order.store.slug)}`}>
                Visit the store
              </Link>
              <Link className="gx-btn gx-btn-secondary" href="/search">
                Continue shopping
              </Link>
            </div>
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}
