import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { productUrl } from "@/config/product.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Card, EmptyState, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

/**
 * One category, across every store.
 *
 * A category is the platform's own list, so this page is the marketplace shelf: a
 * customer sees what every live store sells in it, with the price and the store
 * it comes from. A category with nothing in it says so and offers the way back
 * rather than showing an empty grid.
 */

function readableSlug(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const categoryByName = (name: string) =>
  prisma.category.findFirst({ where: { name, isActive: true }, select: { id: true, name: true, color: true } }).catch(() => null);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoryByName(readableSlug(slug));
  if (!category) return { title: "القسم غير موجود | تجاري" };

  const stocked = await prisma.storefrontProduct
    .count({ where: { categoryId: category.id, isPublished: true, store: { status: "ACTIVE" } } })
    .catch(() => 0);

  const canonical = productUrl(`/category/${encodeURIComponent(category.name)}`);
  const description = `منتجات قسم ${category.name} من متاجر تجاري المنشورة.`;

  return {
    title: `${category.name} | تجاري`,
    description,
    alternates: { canonical },
    // An empty shelf is not a result a search engine should keep.
    robots: stocked ? undefined : { index: false, follow: true },
    openGraph: { type: "website", title: `${category.name} | تجاري`, description, url: canonical, siteName: "تجاري" },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await categoryByName(readableSlug(slug));
  if (!category) notFound();

  const products = await prisma.storefrontProduct
    .findMany({
      where: { categoryId: category.id, isPublished: true, store: { status: "ACTIVE" } },
      orderBy: [{ updatedAt: "desc" }],
      take: 48,
      select: {
        id: true,
        name: true,
        price: true,
        unit: true,
        imageUrl: true,
        store: { select: { slug: true, name: true } },
      },
    })
    .catch(() => []);

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="ابحث عن منتج أو متجر" searchLabel="ابحث في السوق" />

      <main className="gx-public-main">
        <PageTitle
          title={category.name}
          subtitle={products.length ? `${products.length} منتج من متاجر منشورة` : "قسم من أقسام سوق تجاري"}
          action={
            <Link className="gx-link" href="/search">
              كل المتاجر
            </Link>
          }
        />

        {products.length === 0 ? (
          <Card>
            <EmptyState
              icon="box"
              title={`لا توجد منتجات في قسم ${category.name} بعد`}
              body="هذا القسم موجود لكن لا متجر منشور نشر فيه منتجاً حتى الآن. جرّب قسماً آخر أو تصفح المتاجر."
              action={
                <Link className="gx-btn gx-btn-secondary" href="/search">
                  تصفح المتاجر
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="gx-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "var(--s-3)" }}>
            {products.map((product) => (
              <Card key={product.id} as="article">
                <Link
                  href={`/product/${product.id}`}
                  style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)", textDecoration: "none" }}
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10 }}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      style={{ width: "100%", height: 140, borderRadius: 10, background: "var(--surface-2, #f1f3f7)" }}
                    />
                  )}
                  <strong style={{ fontSize: "var(--text-sm)" }}>{product.name}</strong>
                  <span style={{ fontWeight: 800 }}>{product.price} ج.م</span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    {product.store.name} · {product.unit}
                  </span>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
