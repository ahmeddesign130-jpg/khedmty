import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/pos-time.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Card, Chip, PageTitle } from "@/components/ui/primitives";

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
  PREPARING: "Being prepared",
  SHIPPED: "On the way",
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
    },
  });
  if (!order) notFound();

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
