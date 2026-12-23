import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readCart } from "@/lib/cart-server";
import { CART_COOKIE } from "@/lib/cart.mjs";
import { productUrl } from "@/config/product.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Alert, Card, EmptyState, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout | Togarya",
  robots: { index: false, follow: false },
  alternates: { canonical: productUrl("/checkout") },
};

/**
 * Checkout.
 *
 * The browser sends an address and a phone number. It sends no prices: the order's
 * lines, its goods total, its delivery fee and its total are computed here, from
 * the product rows, in the same transaction that writes the order. A cart cookie
 * that was edited to a cheaper price changes nothing, because the cookie only ever
 * held product ids and quantities.
 */

const phonePattern = /^01[0-9]{9}$/;

async function placeOrder(formData: FormData) {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  const address = String(formData.get("address") || "").trim();
  const phone = String(formData.get("phone") || "").replace(/[\s-]/g, "");
  const note = String(formData.get("note") || "").trim().slice(0, 400);

  if (address.length < 10) {
    redirect(`/checkout?error=${encodeURIComponent("Enter the delivery address in full: street, area and building number.")}`);
  }
  if (!phonePattern.test(phone)) {
    redirect(`/checkout?error=${encodeURIComponent("Enter a valid Egyptian mobile number, for example 01012345678.")}`);
  }

  const cart = await readCart();
  if (cart.lines.length === 0 && cart.dropped.length === 0) redirect("/cart");

  // No order is written on a delivery price nobody set.
  if (!cart.deliveryFeeConfigured) {
    redirect(`/checkout?error=${encodeURIComponent("The delivery price is not set yet, so the order was not created. The team is setting it shortly.")}`);
  }

  // Nothing is silently removed or re-priced. If an item stopped being buyable, or
  // its price moved since it was added, the order is refused and the customer is
  // told exactly what changed, so the order they confirm is the order they saw.
  if (cart.dropped.length || cart.changed.length) {
    const parts: string[] = [];
    if (cart.dropped.length) parts.push(`No longer available: ${cart.dropped.map((item) => item.name).join(", ")}`);
    if (cart.changed.length) {
      parts.push(
        `Price changed: ${cart.changed.map((item) => `${item.name} from ${item.was} to ${item.now} EGP`).join(", ")}`,
      );
    }
    redirect(`/cart?notice=${encodeURIComponent(parts.join(" · "))}`);
  }

  // The fee the customer was shown, carried into every order this submit creates.
  const deliveryFeeAmount = cart.deliveryFee;
  if (deliveryFeeAmount === null) {
    redirect(`/checkout?error=${encodeURIComponent("The delivery price is not set yet, so the order was not created.")}`);
  }

  // One order per store: a merchant only ever sees his own.
  const byStore = new Map<string, typeof cart.lines>();
  for (const line of cart.lines) {
    const bucket = byStore.get(line.storeId) || [];
    bucket.push(line);
    byStore.set(line.storeId, bucket);
  }

  const createdIds: string[] = [];

  for (const [storeId, lines] of byStore) {
    const goodsTotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const deliveryFee = Math.max(0, deliveryFeeAmount);

    const order = await prisma.$transaction(async (tx) => {
      const sequence = await tx.numberSequence.upsert({
        where: { scope: "store-order" },
        create: { scope: "store-order", next: 1 },
        update: { next: { increment: 1 } },
      });
      const orderNo = `TG-${String(sequence.next).padStart(6, "0")}`;

      return tx.storeOrder.create({
        data: {
          orderNo,
          storeId,
          customerId: user.id,
          goodsTotal,
          deliveryFee,
          total: goodsTotal + deliveryFee,
          addressText: address,
          customerPhone: phone,
          customerNote: note || null,
          lines: {
            create: lines.map((line) => ({
              storefrontProductId: line.productId,
              nameSnapshot: line.name,
              unitSnapshot: line.unit,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
              lineTotal: line.lineTotal,
            })),
          },
        },
        select: { id: true },
      });
    });

    createdIds.push(order.id);
  }

  // The cart is spent. Emptying it after the orders exist means a failure above
  // leaves the customer with their cart rather than with nothing.
  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE, "", { path: "/", maxAge: 0 });

  redirect(`/orders/${createdIds[0]}?placed=1`);
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  const { error } = await searchParams;
  const cart = await readCart();

  return (
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="Search products or stores" searchLabel="Search the marketplace" />

      <main className="gx-public-main">
        <PageTitle title="Checkout" subtitle="Enter the delivery address and mobile number, and the store prepares your order." />

        {error ? <Alert tone="error">{error}</Alert> : null}

        {cart.lines.length === 0 ? (
          <Card>
            <EmptyState
              icon="cart"
              title="Your cart is empty"
              body="Add a product first, then complete the order."
              action={
                <Link className="gx-btn gx-btn-primary" href="/search">
                  Browse stores
                </Link>
              }
            />
          </Card>
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "start" }}>
            <Card as="section">
              <form action={placeOrder} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>Delivery address</span>
                  <textarea
                    name="address"
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Street, area, building number, floor"
                    style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)", font: "inherit" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>Mobile number</span>
                  <input
                    name="phone"
                    required
                    inputMode="tel"
                    pattern="01[0-9]{9}"
                    placeholder="01012345678"
                    dir="ltr"
                    style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)", font: "inherit" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>Note for the store (optional)</span>
                  <input
                    name="note"
                    placeholder="For example: call before arriving"
                    style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)", font: "inherit" }}
                  />
                </label>
                <button
                  type="submit"
                  className="gx-btn gx-btn-primary"
                  style={{ marginTop: "var(--s-2)" }}
                  disabled={!cart.deliveryFeeConfigured}
                >
                  Confirm the order
                </button>
                {!cart.deliveryFeeConfigured ? (
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    The order cannot complete before the team sets the delivery price. Your cart is saved.
                  </span>
                ) : null}
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  Cash on delivery. The store will contact you to confirm the delivery.
                </span>
              </form>
            </Card>

            <Card as="section">
              <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
                <h2 style={{ margin: 0, fontSize: "var(--text-base)" }}>Order summary</h2>
                {cart.lines.map((line) => (
                  <div key={line.productId} style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-2)", fontSize: "var(--text-sm)" }}>
                    <span>
                      {line.name} × {line.quantity}
                    </span>
                    <span style={{ fontWeight: 700 }}>{line.lineTotal} EGP</span>
                  </div>
                ))}
                <div style={{ height: 1, background: "var(--line-soft)" }} />
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--ink-muted)" }}>Items total</span>
                  <span style={{ fontWeight: 800 }}>{cart.goodsTotal} EGP</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--ink-muted)" }}>Delivery</span>
                  <span style={{ fontWeight: 800 }}>
                    {cart.deliveryFeeConfigured ? `${cart.deliveryFee} EGP` : "Not priced yet"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 800 }}>Total</span>
                  <span style={{ fontWeight: 800 }}>{cart.total} EGP</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
