import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Button, Card, Chip, EmptyState } from "@/components/ui/primitives";
import { PUBLIC_STORE } from "@/lib/public-store";
import { ProductThumb } from "@/components/product-thumb";
import { rankByQuery } from "@/lib/search/match";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Search | Togarya",
  description: "Search products and stores on Togarya: published prices and the stores that sell them.",
};

type SearchParams = { q?: string; sort?: string };

type ProductRow = {
  id: string;
  name: string;
  price: number;
  unit: string;
  imageUrl: string | null;
  store: { name: string; slug: string };
};

type StoreRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  city: string | null;
  logoUrl: string | null;
  themePrimary: string | null;
  idVerifiedAt: Date | null;
};

/**
 * The public marketplace search. It reads published stores only, and it says so
 * when there is nothing to show rather than filling the page with invented
 * shops. Products join this list once a store can publish a catalogue.
 */
export default async function MarketplaceSearch({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = (await searchParams) ?? {};
  const q = (params.q ?? "").trim();
  const newestFirst = params.sort === "new";

  let stores: StoreRow[] = [];
  try {
    const published = await prisma.store.findMany({
      where: PUBLIC_STORE,
      orderBy: newestFirst ? { createdAt: "desc" } : { name: "asc" },
      take: 48,
      select: { id: true, slug: true, name: true, description: true, city: true, logoUrl: true, themePrimary: true, idVerifiedAt: true },
    });
    // Store names are matched the same way product names are: the shopper's
    // spelling normalised, and the other language's word for the same thing.
    stores = q ? rankByQuery(published.map((store) => ({ ...store, extra: store.city })), q) : published;
  } catch {
    stores = [];
  }

  // A shopper types what they want to buy, not the name of a shop. Products are
  // matched by their own name and description, and only from a store the public
  // may see, so a test or unpublished shop cannot surface here.
  // Matching happens here rather than in the database because the database cannot
  // fold the alef variants, the teh marbuta or a typo onto one spelling, and it
  // does not know that عجل and bicycle are the same product. The catalogue is
  // read once per search and ranked; when it outgrows this, the folded text moves
  // into a column of its own and this ranking runs over the candidates.
  let products: ProductRow[] = [];
  if (q) {
    try {
      const published = await prisma.storefrontProduct.findMany({
        where: { isPublished: true, store: PUBLIC_STORE },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          unit: true,
          imageUrl: true,
          category: { select: { name: true } },
          store: { select: { name: true, slug: true } },
        },
      });
      products = rankByQuery(
        published.map((product) => ({ ...product, extra: product.category?.name ?? "" })),
        q,
      )
        .slice(0, 24)
        .map(({ id, name, price, unit, imageUrl, store }) => ({ id, name, price, unit, imageUrl, store }));
    } catch {
      products = [];
    }
  }

  return (
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <header className="gx-public-head">
        <div className="gx-public-bar">
          <Link href="/" className="gx-brand" aria-label="Togarya">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>Togarya</span>
          </Link>
          <form className="gx-public-search" action="/search" method="GET">
            <label className="gx-search">
              <Icon name="search" size={18} />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search products or stores"
                aria-label="Search stores"
              />
            </label>
            <button type="submit" className="gx-btn gx-btn-primary gx-search-go" aria-label="Search">
              <Icon name="search" size={18} />
            </button>
          </form>
          <nav className="gx-public-links" aria-label="Your account">
            <Link href="/account" className="gx-public-link">
              <Icon name="users" size={18} />
              <span>My account</span>
            </Link>
            <Link href="/orders" className="gx-public-link">
              <Icon name="receipt" size={18} />
              <span>My orders</span>
            </Link>
          </nav>
        </div>
        <div className="gx-cat-strip">
          <Link href="/search" className="gx-cat">All stores</Link>
          <Link href="/search?sort=new" className="gx-cat">New arrivals</Link>
        </div>
      </header>

      <main className="gx-public-main">
        {q ? (
          <section>
            <div className="gx-row-head">
              <h1>Products matching «{q}»</h1>
              <span className="gx-link">{products.length ? `${products.length} products` : ""}</span>
            </div>
            {products.length ? (
              <div className="gx-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "var(--s-3)" }}>
                {products.map((product) => (
                  <Card key={product.id} as="article">
                    <a
                      href={`/product/${product.id}`}
                      style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)", textDecoration: "none" }}
                    >
                      <ProductThumb src={product.imageUrl} name={product.name} store={product.store.name} />
                      <strong style={{ fontSize: "var(--text-sm)" }}>{product.name}</strong>
                      <span style={{ fontWeight: 800 }}>EGP {product.price}</span>
                      <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                        {product.unit} · {product.store.name}
                      </span>
                    </a>
                  </Card>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>No product by that name. Try another word, or search the stores below.</p>
            )}
          </section>
        ) : null}

        <section>
          <div className="gx-row-head">
            <h1>{q ? `Stores matching «${q}»` : "All stores"}</h1>
            <span className="gx-link">{stores.length ? `${stores.length} stores` : ""}</span>
          </div>
          {stores.length ? (
            <div className="gx-store-grid">
              {stores.map((store) => (
                <Card key={store.id} as="article">
                  <Link href={`/store/${store.slug}`} className="gx-store-card">
                    <span
                      className="gx-store-logo"
                      style={store.themePrimary ? { background: store.themePrimary, color: "#fff" } : undefined}
                    >
                      {store.logoUrl ? <img src={store.logoUrl} alt="" width={44} height={44} /> : store.name.slice(0, 1)}
                    </span>
                    <span className="gx-store-body">
                      <span className="gx-store-name">{store.name}</span>
                      <span className="gx-store-meta">{store.city || "Egypt"}</span>
                      {store.description ? <span className="gx-store-desc">{store.description}</span> : null}
                    </span>
                    <span style={{ display: "flex", gap: "var(--s-1)", flexWrap: "wrap" }}>
                      {store.idVerifiedAt ? <Chip tone="ok">Verified</Chip> : null}
                      <Chip tone="ok">Open</Chip>
                    </span>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon="store"
                title={q ? "No store by that name" : "No stores published yet"}
                body={
                  q
                    ? "Try another name, or browse all published stores."
                    : "The first store approved by the team appears here right away. If you run a store, open it and complete the subscription to show it to customers."
                }
                action={
                  q ? (
                    <Button href="/search" variant="secondary">All stores</Button>
                  ) : (
                    <Button href="/open-store" variant="secondary">Open your store</Button>
                  )
                }
              />
            </Card>
          )}
        </section>
      </main>

      <footer className="gx-public-foot">
        <span>Togarya · The Egyptian store marketplace</span>
        <Link href="/terms">Terms and conditions</Link>
      </footer>
    </div>
  );
}
