import Link from "next/link";
import { PRODUCT } from "@/config/product.mjs";

export const metadata = {
  title: `الصفحة غير موجودة | ${PRODUCT.nameAr}`,
  description: "الرابط الذي فتحته غير موجود. ارجع إلى السوق أو تصفّح المتاجر.",
  robots: { index: false, follow: false },
};

/**
 * A wrong address, in the product's own voice.
 *
 * Next's default 404 is English and left-to-right, which reads as a broken site
 * inside an Arabic marketplace. This one stays in the layout, keeps the brand
 * where every other page puts it, and offers the two ways back that actually
 * exist rather than a dead end.
 */
export default function NotFound() {
  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div
          className="gx-card"
          style={{ padding: "var(--s-6)", maxWidth: 620, margin: "0 auto", textAlign: "center" }}
        >
          <p
            aria-hidden="true"
            style={{
              fontSize: "var(--text-2xl)",
              fontWeight: 800,
              letterSpacing: 2,
              color: "var(--ink-muted)",
              margin: 0,
            }}
          >
            404
          </p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginTop: "var(--s-2)" }}>
            الصفحة غير موجودة
          </h1>
          <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>
            الرابط الذي فتحته غير موجود، أو أن المتجر غيّر عنوانه. جرّب من السوق مباشرة.
          </p>
          <div
            style={{
              display: "flex",
              gap: "var(--s-2)",
              justifyContent: "center",
              flexWrap: "wrap",
              marginTop: "var(--s-4)",
            }}
          >
            <Link href="/" className="gx-btn gx-btn-primary">الرجوع إلى السوق</Link>
            <Link href="/search" className="gx-btn gx-btn-secondary">تصفّح المتاجر</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
