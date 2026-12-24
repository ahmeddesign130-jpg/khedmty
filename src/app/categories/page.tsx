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
  title: "Categories | Togarya",
  description: "Browse the Togarya marketplace categories: each one gathers the products of published stores in one place.",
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
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <PublicHeader searchPlaceholder="Search products or stores" searchLabel="Search the marketplace" />

      <main className="gx-public-main">
        <PageTitle title="Categories" subtitle="Each category gathers the products of the stores published on Togarya." />

        {categories.length === 0 ? (
          <Card>
            <EmptyState
              icon="store"
              title="No categories with products yet"
              body="A category appears here once an approved store publishes a product in it."
              action={
                <Link className="gx-btn gx-btn-secondary" href="/search">
                  Browse stores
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
                    {totals.get(category.id)} products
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
