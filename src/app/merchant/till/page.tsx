import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { storeForAccount } from "@/lib/store-scope";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "My till | Togarya", robots: { index: false, follow: false } };

/**
 * The merchant's own till.
 *
 * Not the platform's till: this one can only ever see the store that belongs to
 * the signed-in account, and it says so plainly when there is no such store
 * rather than showing an empty shop that looks like a working one.
 */
export default async function MerchantTill() {
  const scoped = await storeForAccount();
  if (!scoped) redirect("/login?next=/merchant/till");
  const { user, store } = scoped;

  const chrome = (body: React.ReactNode) => (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 900, margin: "0 auto", padding: "var(--s-4)" }}>
        <div className="gx-page-bar" style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={26} height={26} />
            <span>Togarya for merchants</span>
          </Link>
          <Link className="gx-link" href="/merchant/products" style={{ marginInlineStart: "auto" }}>
            <Icon name="box" size={16} /> Products
          </Link>
          <Link className="gx-link" href="/merchant/orders">
            <Icon name="receipt" size={16} /> Orders
          </Link>
        </div>
        {body}
      </div>
    </main>
  );

  if (!store) {
    return chrome(
      <>
        <PageTitle title="My till" subtitle="The till opens once you have a store." />
        <EmptyState
          icon="store"
          title="No store on this account yet"
          body={`The till belongs to a store, and ${user.displayName || "this account"} does not have one. Open your store and the till appears here with your own products.`}
          action={<Link className="gx-btn gx-btn-primary" href="/open-store/payment">Open your store</Link>}
        />
      </>,
    );
  }

  const [products, recentOrders] = await Promise.all([
    prisma.storefrontProduct.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, name: true, price: true, unit: true, isPublished: true },
    }),
    prisma.storeOrder.findMany({
      where: { storeId: store.id },
      orderBy: { placedAt: "desc" },
      take: 10,
      select: { id: true, orderNo: true, status: true, total: true },
    }),
  ]);
  const published = products.filter((product) => product.isPublished).length;
  const takings = recentOrders.filter((order) => order.status !== "CANCELLED").reduce((sum, order) => sum + order.total, 0);

  return chrome(
    <>
      <PageTitle title="My till" subtitle={`${store.name} · only this store's products and orders appear here`} />
      <div style={{ display: "grid", gap: "var(--s-3)", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <StatCard label="Products" value={String(products.length)} note={`${published} published`} />
        <StatCard label="Recent orders" value={String(recentOrders.length)} note="last ten" />
        <StatCard label="Their total" value={formatMoney(takings)} note="last ten orders" />
      </div>
      <Card>
        <CardHead title="Your products" action={<Link className="gx-link" href="/merchant/products">Manage</Link>} />
        {products.length === 0 ? (
          <EmptyState icon="box" title="No products yet" body="Add a product and it appears here for the till." action={<Link className="gx-btn gx-btn-primary" href="/merchant/products">Add a product</Link>} />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {products.slice(0, 8).map((product) => (
              <div key={product.id} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                <strong>{product.name}</strong>
                <span>{formatMoney(product.price)}</span>
                <span style={{ color: "var(--ink-muted)" }}>{product.unit}</span>
                <Chip>{product.isPublished ? "Published" : "Hidden"}</Chip>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card>
        <CardHead title="Recent orders" action={<Link className="gx-link" href="/merchant/orders">All orders</Link>} />
        {recentOrders.length === 0 ? (
          <EmptyState icon="receipt" title="No orders yet" body="An order from a customer appears here the moment it is placed." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {recentOrders.map((order) => (
              <div key={order.id} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                <strong>{order.orderNo}</strong>
                <span>{order.status}</span>
                <span>{formatMoney(order.total)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>,
  );
}
