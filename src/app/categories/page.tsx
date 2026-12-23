import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { productUrl } from "@/config/product.mjs";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { Card, EmptyState, PageTitle } from "@/components/ui/primitives";
import { PUBLIC_STORE } from "@/lib/public-store";

export const dynamic = "force-dynamic";

/**
 * The marketplace's categories.
 *
 * Only a category that has something to sell is listed: a customer who taps one
 * must land on products, not on an apology. A category with no products is still
 * a real page and says so when reached directly, but nothing links to it.
 */

const categoryPath = (name: string) => `/category/${encodeURIComponent(name)}`;

export const metadata: Metadata = {
  title: "الأقسام | تجاري",
  description: "تصفح أقسام سوق تجاري: كل قسم يجمع منتجات المتاجر المنشورة في مكان واحد.",
  alternates: { canonical: productUrl("/categories") },
};

export default async function CategoriesPage() {
  // Counted in one pass over the published products of live stores, so a category
  // whose products are all hidden or belong to an unpublished store drops out.
  const counts = await prisma.storefrontProduct
    .groupBy({
      by: ["categoryId"],
      where: { isPublished: true, categoryId: { not: null }, store: PUBLIC_STORE },
      _count: { _all: true },
    })
    .catch(() => []);

  const totals = new Map(counts.filter((row) => row.categoryId).map((row) => [row.categoryId as string, row._count._all]));

  const categories = totals.size
    ? await prisma.category
        .findMany({
          where: { id: { in: [...totals.keys()] }, isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true, color: true },
        })
        .catch(() => [])
    : [];

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="ابحث عن منتج أو متجر" searchLabel="ابحث في السوق" />

      <main className="gx-public-main">
        <PageTitle title="الأقسام" subtitle="كل قسم يجمع منتجات المتاجر المنشورة على تجاري." />

        {categories.length === 0 ? (
          <Card>
            <EmptyState
              icon="store"
              title="لا توجد أقسام فيها منتجات بعد"
              body="القسم يظهر هنا عندما ينشر متجر معتمد منتجاً فيه."
              action={
                <Link className="gx-btn gx-btn-secondary" href="/search">
                  تصفح المتاجر
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="gx-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "var(--s-3)" }}>
            {categories.map((category) => (
              <Card key={category.id} as="article">
                <Link
                  href={categoryPath(category.name)}
                  style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)", textDecoration: "none" }}
                >
                  <span
                    aria-hidden="true"
                    style={{ width: 34, height: 6, borderRadius: 999, background: category.color }}
                  />
                  <strong style={{ fontSize: "var(--text-sm)" }}>{category.name}</strong>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    {totals.get(category.id)} منتج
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
