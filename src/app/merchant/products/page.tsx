import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, PageTitle } from "@/components/ui/primitives";
import StoreLink from "@/components/store-link";
import ProductManager from "./ProductManager";
import { MerchantNoStore } from "@/components/merchant-no-store";

export const dynamic = "force-dynamic";
export const metadata = { title: "My store products | Togarya", robots: { index: false, follow: false } };

/**
 * The merchant's own catalogue.
 *
 * Everything here belongs to the store resolved from the signed-in account, so
 * there is no store to choose and nothing to swap. A product is created
 * unpublished and the merchant publishes it explicitly; a published product is
 * what customers see on the store page.
 */
export default async function MerchantProducts() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, suspendedReason: true },
  });
  if (!store) return <MerchantNoStore name={user.displayName} />;

  const [products, categories] = await Promise.all([
    prisma.storefrontProduct.findMany({
      where: { storeId: store.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        description: true,
        unit: true,
        price: true,
        imageUrl: true,
        isPublished: true,
        categoryId: true,
        category: { select: { name: true } },
      },
    }),
    // The marketplace's category list: the customer browses these across every
    // store, so a product filed here is what puts it on a category page.
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 900, margin: "0 auto", padding: "var(--s-4)" }}>
        <div className="gx-page-bar" style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={26} height={26} />
            <span>Togarya for merchants</span>
          </Link>
          <Link className="gx-link" href="/merchant/till" style={{ marginInlineStart: "auto" }}>
            <Icon name="wallet" size={16} /> Till
          </Link>
          <Link className="gx-link" href="/open-store/status">
            <Icon name="store" size={16} /> Store status
          </Link>
        </div>

        <PageTitle
          title="My store products"
          subtitle={`${store.name} · a product stays hidden from customers until you publish it.`}
        />

        {store.status === "ACTIVE" ? <StoreLink slug={store.slug} /> : null}

        <Card>
          <CardHead title={`Products (${products.length})`} />
          <ProductManager products={products} categories={categories} storeStatus={store.status} suspendedReason={store.suspendedReason} storeSlug={store.slug} />
        </Card>
      </div>
    </main>
  );
}
