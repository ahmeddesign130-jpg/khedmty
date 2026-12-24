import type { Metadata } from "next";
import Link from "next/link";
import { readCart } from "@/lib/cart-server";
import { productUrl } from "@/config/product.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Alert, Card, EmptyState, PageTitle } from "@/components/ui/primitives";
import { CartLineControls } from "@/components/cart-line-controls";
import { ProductThumb } from "@/components/product-thumb";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cart | Togarya",
  robots: { index: false, follow: false },
  alternates: { canonical: productUrl("/cart") },
};

/**
 * The cart.
 *
 * Everything here is read from the database at render time: a product that was
 * unpublished or whose store was suspended since it was added is not in the cart,
 * and the totals are the server's.
 */
export default async function CartPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const cart = await readCart();
  const { notice } = await searchParams;

  // What changed since the item was added, said out loud rather than applied
  // quietly: a dropped product, or a price that moved.
  const notices: string[] = [];
  if (notice) notices.push(notice);
  if (cart.dropped.length) notices.push(`No longer available: ${cart.dropped.map((item) => item.name).join(", ")}`);
  if (cart.changed.length) {
    notices.push(`Price changed: ${cart.changed.map((item) => `${item.name} from ${item.was} to ${item.now} EGP`).join(", ")}`);
  }

  return (
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="Search products or stores" searchLabel="Search the marketplace" />

      <main className="gx-public-main">
        <PageTitle title="Cart" subtitle={cart.lines.length ? `${cart.lines.length} items in your cart` : "Your cart is empty right now"} />

        {notices.map((line) => (
          <Alert key={line} tone="warn">
            {line}
          </Alert>
        ))}

        {cart.lines.length === 0 ? (
          <Card>
            <EmptyState
              icon="cart"
              title="Nothing in the cart yet"
              body="Add a product from a product page or from a store, and it appears here with its price and delivery."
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
              <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
                {cart.lines.map((line) => (
                  <div key={line.productId} style={{ display: "grid", gap: "var(--s-2)", borderBottom: "1px solid var(--line-soft)", paddingBottom: "var(--s-3)" }}>
                    <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center" }}>
                      <span style={{ width: 72, flex: "0 0 72px" }}>
                        <ProductThumb src={null} name={line.name} store={line.storeName} height={72} radius={8} />
                      </span>
                      <span style={{ display: "grid", gap: 2 }}>
                        <Link className="gx-link" href={`/product/${line.productId}`} style={{ fontWeight: 800 }}>
                          {line.name}
                        </Link>
                        <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                          {line.storeName} · {line.unit}
                        </span>
                        <span style={{ fontWeight: 800 }}>EGP {line.unitPrice}</span>
                      </span>
                      <span style={{ marginInlineStart: "auto", fontWeight: 800 }}>EGP {line.lineTotal}</span>
                    </div>
                    <CartLineControls productId={line.productId} quantity={line.quantity} />
                  </div>
                ))}
              </div>
            </Card>

            <Card as="section">
              <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
                <h2 style={{ margin: 0, fontSize: "var(--text-base)" }}>Summary</h2>
                <Row label="Items total" value={`EGP ${cart.goodsTotal}`} />
                <Row
                  label="Delivery"
                  value={cart.deliveryFeeConfigured ? `EGP ${cart.deliveryFee}` : "Quoted by the store"}
                />
                <div style={{ height: 1, background: "var(--line-soft)" }} />
                <Row label="Items total" value={`EGP ${cart.goodsTotal}`} strong />
                <Link className="gx-btn gx-btn-primary" href="/checkout" style={{ marginTop: "var(--s-2)" }}>
                  Checkout
                </Link>
                <Link className="gx-link" href="/search" style={{ textAlign: "center" }}>
                  Continue shopping
                </Link>
              </div>
            </Card>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-2)" }}>
      <span style={{ color: strong ? "var(--ink)" : "var(--ink-muted)", fontWeight: strong ? 800 : 400 }}>{label}</span>
      <span style={{ fontWeight: 800 }}>{value}</span>
    </div>
  );
}
