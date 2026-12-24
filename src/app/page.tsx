import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Button, Card, Chip, EmptyState } from "@/components/ui/primitives";
import { PUBLIC_STORE } from "@/lib/public-store";
import { ScrollReveal } from "@/components/scroll-reveal";

export const dynamic = "force-dynamic";

/**
 * The public home. It is the marketplace, not the till: nothing here links to
 * the POS, and a signed-out visitor sees this page rather than a cashier login.
 * Stores are real rows; when there are none, the empty state says so instead of
 * showing invented shops.
 */
export default async function MarketplaceHome() {
  // The public root must render even if the merchant tables are not in this
  // database yet: a marketplace with no stores is an empty state, not a crash.
  let stores: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    city: string | null;
    logoUrl: string | null;
    themePrimary: string | null;
  }[] = [];
  try {
    stores = await prisma.store.findMany({
      where: PUBLIC_STORE,
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, slug: true, name: true, description: true, city: true, logoUrl: true, themePrimary: true },
    });
  } catch {
    stores = [];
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
              <input type="search" name="q" placeholder="Search products or stores" aria-label="Search stores" />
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

      <ScrollReveal />
      <main className="gx-public-main">
        <section className="gx-hero" data-reveal>
          <div className="gx-hero-copy">
            <h1>Every store in your city, in one place</h1>
            <p>Order from verified stores in your city and pay cash on delivery. The store quotes the delivery for your address.</p>
            <div className="gx-hero-actions">
              <Button href="/search">Start shopping</Button>
              <Button href="/open-store" variant="secondary">Open your store</Button>
            </div>
          </div>
          <div className="gx-hero-badges">
            <span className="gx-chip gx-chip-ok">Verified stores</span>
            <span className="gx-chip gx-chip-info">Cash on delivery</span>
            <span className="gx-chip gx-chip-neutral">Delivery quoted per order</span>
          </div>
        </section>

        <section>
          <div className="gx-row-head" data-reveal>
            <h2>Stores on Togarya</h2>
            <Link href="/search" className="gx-link">All stores →</Link>
          </div>
          {stores.length ? (
            <div className="gx-store-grid">
              {stores.map((store) => (
                <Card key={store.id} as="article">
                  <Link href={`/store/${store.slug}`} className="gx-store-card" data-reveal>
                    <span className="gx-store-logo" style={store.themePrimary ? { background: store.themePrimary, color: "#fff" } : undefined}>
                      {store.logoUrl ? <img src={store.logoUrl} alt="" width={44} height={44} /> : store.name.slice(0, 1)}
                    </span>
                    <span className="gx-store-body">
                      <span className="gx-store-name">{store.name}</span>
                      <span className="gx-store-meta">{store.city || "Egypt"}</span>
                      {store.description ? <span className="gx-store-desc">{store.description}</span> : null}
                    </span>
                    <Chip tone="ok">Open</Chip>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon="store"
                title="No stores published yet"
                body="The first store approved by the team appears here right away. If you run a store, open it and complete the subscription to show it to customers."
                action={<Button href="/open-store" variant="secondary">Open your store</Button>}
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
