import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { productUrl } from "@/config/product.mjs";
import { Icon } from "@/components/ui/icon";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Card, Chip } from "@/components/ui/primitives";
import { ProductThumb } from "@/components/product-thumb";
import { AddToCart } from "@/components/add-to-cart";
import { ScrollReveal } from "@/components/scroll-reveal";

export const dynamic = "force-dynamic";

/**
 * One product, as a customer sees it.
 *
 * The page exists for a published product of a live store. Anything else is a
 * preview for the store's owner, who can open the page he is about to publish
 * and see it exactly as a customer would, and a real 404 for everyone else.
 *
 * There is no order button here on purpose: the cart is not built yet, and a
 * button that does nothing is worse than a link to the store that does.
 */

const productById = async (id: string) =>
  prisma.storefrontProduct
    .findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        unit: true,
        price: true,
        isPublished: true,
        updatedAt: true,
        category: { select: { name: true } },
        store: {
          select: {
            id: true,
            slug: true,
            name: true,
            status: true,
            isTest: true,
            ownerId: true,
            city: true,
            address: true,
            phone: true,
            whatsapp: true,
            logoUrl: true,
            themePrimary: true,
          },
        },
      },
    })
    .catch(() => null);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await productById(id);
  const ar = (await cookies()).get("tg-locale")?.value === "ar";
  const brand = ar ? "تجاري" : "Togarya";
  if (!product) return { title: ar ? "المنتج غير موجود | تجاري" : `Product not found | ${brand}` };

  const live = product.isPublished && product.store.status === "ACTIVE" && !product.store.isTest;
  const description =
    product.description ||
    (ar
      ? `${product.name} من ${product.store.name} على تجاري · ${product.price} ج.م`
      : `${product.name} from ${product.store.name} on Togarya · ${product.price} EGP`);
  const canonical = productUrl(`/product/${product.id}`);

  return {
    title: `${product.name} | ${product.store.name} | ${brand}`,
    description,
    alternates: { canonical },
    robots: live ? undefined : { index: false, follow: false },
    openGraph: {
      type: "website",
      title: `${product.name} | ${product.store.name}`,
      description,
      url: canonical,
      siteName: brand,
      ...(product.imageUrl ? { images: [{ url: product.imageUrl, alt: product.name }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await productById(id);
  if (!product) notFound();

  const live = product.isPublished && product.store.status === "ACTIVE" && !product.store.isTest;
  if (!live) {
    const user = await getCurrentUser().catch(() => null);
    if (!user || user.id !== product.store.ownerId) notFound();
  }

  const storeHref = `/store/${encodeURIComponent(product.store.slug)}`;
  const categoryHref = product.category ? `/category/${encodeURIComponent(product.category.name)}` : null;

  const structuredData = live
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        ...(product.description ? { description: product.description } : {}),
        ...(product.imageUrl ? { image: product.imageUrl } : {}),
        ...(product.category ? { category: product.category.name } : {}),
        offers: {
          "@type": "Offer",
          price: product.price,
          priceCurrency: "EGP",
          url: productUrl(`/product/${product.id}`),
          seller: { "@type": "Store", name: product.store.name },
        },
      }
    : null;

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="ابحث عن منتج أو متجر" searchLabel="ابحث في السوق" />

      <ScrollReveal />
      <main className="gx-public-main">
        {!live ? (
          <div className="gx-alert gx-alert-warn" style={{ marginBottom: "var(--s-3)" }}>
            معاينة: هذا المنتج لا يراه العملاء بعد. تظهر لك هذه الصفحة لأنك صاحب المتجر.
          </div>
        ) : null}

        <nav aria-label="مسار التصفح" style={{ marginBottom: "var(--s-2)", fontSize: "var(--text-xs)" }}>
          <Link className="gx-link" href={storeHref}>
            {product.store.name}
          </Link>
          {product.category && categoryHref ? (
            <>
              <span style={{ color: "var(--ink-muted)" }}> · </span>
              <Link className="gx-link" href={categoryHref}>
                {product.category.name}
              </Link>
            </>
          ) : null}
        </nav>

        <Card as="article">
          <div
            style={{
              display: "grid",
              gap: "var(--s-3)",
              padding: "var(--s-3)",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              alignItems: "start",
            }}
          >
            <ProductThumb
              src={product.imageUrl}
              name={product.name}
              store={product.store.name}
              height={340}
              radius={12}
              large
            />

            <div style={{ display: "grid", gap: "var(--s-2)" }}>
              <h1 style={{ fontSize: "var(--text-lg)", margin: 0 }}>{product.name}</h1>
              <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "var(--text-lg)" }}>{product.price} ج.م</strong>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{product.unit}</span>
                {product.category ? <Chip tone="neutral">{product.category.name}</Chip> : null}
              </div>
              {product.description ? (
                <p style={{ color: "var(--ink)", fontSize: "var(--text-sm)", margin: 0, lineHeight: 1.8 }}>
                  {product.description}
                </p>
              ) : null}

              <div style={{ display: "grid", gap: "var(--s-2)", marginTop: "var(--s-2)" }}>
                <AddToCart productId={product.id} price={product.price} name={product.name} disabled={!live} />
                <Link className="gx-btn gx-btn-secondary" href={storeHref}>
                  <Icon name="store" size={18} /> اذهب إلى المتجر
                </Link>
                {product.store.whatsapp ? (
                  <a
                    className="gx-btn gx-btn-secondary"
                    href={`https://wa.me/2${product.store.whatsapp.replace(/^0/, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="phone" size={18} /> واتساب المتجر
                  </a>
                ) : null}
                {product.store.phone ? (
                  <a className="gx-btn gx-btn-secondary" href={`tel:${product.store.phone}`}>
                    <Icon name="phone" size={18} /> اتصل بالمتجر
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </Card>

        <section style={{ marginTop: "var(--s-3)" }}>
          <Card>
            <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", padding: "var(--s-3)", flexWrap: "wrap" }}>
              <span
                className="gx-store-logo"
                style={product.store.themePrimary ? { background: product.store.themePrimary, color: "#fff" } : undefined}
              >
                {product.store.logoUrl ? <img src={product.store.logoUrl} alt="" width={44} height={44} /> : product.store.name.slice(0, 1)}
              </span>
              <div style={{ display: "grid", gap: 2 }}>
                <Link className="gx-link" href={storeHref} style={{ fontWeight: 800 }}>
                  {product.store.name}
                </Link>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  {[product.store.city, product.store.address].filter(Boolean).join(" · ") || "مصر"}
                </span>
              </div>
              <Link className="gx-btn gx-btn-secondary" href={storeHref} style={{ marginInlineStart: "auto" }}>
                منتجات المتجر
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <PublicFooter />

      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      ) : null}
    </div>
  );
}
