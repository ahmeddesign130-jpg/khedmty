import Link from "next/link";
import { PRODUCT } from "@/config/product.mjs";

export const metadata = {
  title: `Page not found | ${PRODUCT.name}`,
  description: "The link you opened does not exist. Go back to the marketplace or browse the stores.",
  robots: { index: false, follow: false },
};

/**
 * A wrong address, in the product's own voice.
 *
 * Next's default 404 is English and left-to-right, which reads as a broken site
 * inside an Arabic marketplace. This one stays in the product's own shell, reads
 * right to left like every other card, and offers the two ways back that
 * actually exist rather than a dead end.
 */
export default function NotFound() {
  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div
          className="gx-card"
          style={{ padding: "var(--s-6)", maxWidth: 620, margin: "0 auto" }}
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
            Page not found
          </h1>
          <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>
            The link you opened does not exist, or the store changed its address. Try again from the marketplace.
          </p>
          <div
            style={{
              display: "flex",
              gap: "var(--s-2)",
              justifyContent: "flex-start",
              flexWrap: "wrap",
              marginTop: "var(--s-4)",
            }}
          >
            <Link href="/" className="gx-btn gx-btn-primary">Back to the marketplace</Link>
            <Link href="/search" className="gx-btn gx-btn-secondary">Browse the stores</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
