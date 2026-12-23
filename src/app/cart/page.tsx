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
  title: "السلة | تجاري",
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
  if (cart.dropped.length) notices.push(`لم يعد متاحاً: ${cart.dropped.map((item) => item.name).join("، ")}`);
  if (cart.changed.length) {
    notices.push(`تغيّر السعر: ${cart.changed.map((item) => `${item.name} من ${item.was} إلى ${item.now} ج.م`).join("، ")}`);
  }

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="ابحث عن منتج أو متجر" searchLabel="ابحث في السوق" />

      <main className="gx-public-main">
        <PageTitle title="السلة" subtitle={cart.lines.length ? `${cart.lines.length} منتج في سلتك` : "سلتك فارغة الآن"} />

        {notices.map((line) => (
          <Alert key={line} tone="warn">
            {line}
          </Alert>
        ))}

        {cart.lines.length === 0 ? (
          <Card>
            <EmptyState
              icon="cart"
              title="لا شيء في السلة بعد"
              body="أضف منتجاً من صفحة المنتج أو من متجر، وسيظهر هنا مع السعر والتوصيل."
              action={
                <Link className="gx-btn gx-btn-primary" href="/search">
                  تصفح المتاجر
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
                        <span style={{ fontWeight: 800 }}>{line.unitPrice} ج.م</span>
                      </span>
                      <span style={{ marginInlineStart: "auto", fontWeight: 800 }}>{line.lineTotal} ج.م</span>
                    </div>
                    <CartLineControls productId={line.productId} quantity={line.quantity} />
                  </div>
                ))}
              </div>
            </Card>

            <Card as="section">
              <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
                <h2 style={{ margin: 0, fontSize: "var(--text-base)" }}>الملخص</h2>
                <Row label="إجمالي المنتجات" value={`${cart.goodsTotal} ج.م`} />
                <Row
                  label="التوصيل"
                  value={cart.deliveryFeeConfigured ? `${cart.deliveryFee} ج.م` : "لم تُحدَّد قيمته بعد"}
                />
                <div style={{ height: 1, background: "var(--line-soft)" }} />
                <Row label="الإجمالي" value={`${cart.total} ج.م`} strong />
                <Link className="gx-btn gx-btn-primary" href="/checkout" style={{ marginTop: "var(--s-2)" }}>
                  إتمام الطلب
                </Link>
                <Link className="gx-link" href="/search" style={{ textAlign: "center" }}>
                  أكمل التسوق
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
