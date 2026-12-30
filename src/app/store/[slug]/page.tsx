import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { productUrl } from "@/config/product.mjs";
import { Icon } from "@/components/ui/icon";
import { Button, Card, Chip, EmptyState } from "@/components/ui/primitives";
import { ProductThumb } from "@/components/product-thumb";
import { AddToCart } from "@/components/add-to-cart";
import { ScrollReveal } from "@/components/scroll-reveal";

export const dynamic = "force-dynamic";

/**
 * A published store, as a customer sees it.
 *
 * The catalogue is the merchant's published list, with prices as the merchant
 * set them. Until there is one the page says so plainly instead of showing
 * products that cannot be bought.
 *
 * The store's own owner can open this page before it goes live: he sees exactly
 * what he is about to publish, marked as a preview and kept out of search
 * results, rather than guessing from a form.
 */

/** A slug arrives percent-encoded when it is not ASCII, so decode it first. */
function readableSlug(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const storeBySlug = async (slug: string) =>
  prisma.store
    .findFirst({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        city: true,
        address: true,
        phone: true,
        whatsapp: true,
        logoUrl: true,
        themePrimary: true,
        status: true,
        isTest: true,
        idVerifiedAt: true,
        ownerId: true,
        owner: { select: { bannedAt: true } },
        updatedAt: true,
      },
    })
    .catch(() => null);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await storeBySlug(readableSlug(slug));
  if (!store) return { title: "Store not found | Togarya" };

  // A banned owner's store is not public, whatever its status says.
  const published = store.status === "ACTIVE" && !store.isTest && !store.owner?.bannedAt;
  if (!published) {
    // A store that is not live is a preview for its owner only. Anyone else gets
    // a real 404: notFound() here, in the metadata, is what makes the status code
    // agree with the page a person sees. Returning a title instead produced a
    // 200 with a not-found body, which crawlers and link checkers read as a page.
    const user = await getCurrentUser().catch(() => null);
    if (!user || user.id !== store.ownerId) notFound();
  }

  const description = store.description || `${store.name} on Togarya${store.city ? ` · ${store.city}` : ""}`;
  const canonical = productUrl(`/store/${store.slug}`);

  return {
    title: `${store.name} | Togarya`,
    description,
    alternates: { canonical },
    // A store that is not live yet is a preview for its owner, not a result.
    robots: published ? undefined : { index: false, follow: false },
    openGraph: {
      type: "website",
      title: store.name,
      description,
      url: canonical,
      siteName: "Togarya",
      ...(store.logoUrl ? { images: [{ url: store.logoUrl, alt: store.name }] } : {}),
    },
    twitter: {
      card: store.logoUrl ? "summary_large_image" : "summary",
      title: store.name,
      description,
    },
  };
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await storeBySlug(readableSlug(slug));
  if (!store) notFound();

  const user = await getCurrentUser().catch(() => null);
  const isOwner = Boolean(user && user.id === store.ownerId);
  // A banned owner's store is not public, whatever its status says.
  const published = store.status === "ACTIVE" && !store.isTest && !store.owner?.bannedAt;
  // A store that is not live is visible only to the account that owns it.
  if (!published && !isOwner) notFound();

  // Every published product of this store, not the first page of them: the store's
  // own page is its catalogue. They are grouped by the marketplace category the
  // owner filed them under, so a shop with fifty things reads as a shop with
  // sections instead of one long wall of cards. The cap is a guard against a
  // pathological catalogue, and the page says so rather than dropping items quietly.
  const CATALOGUE_LIMIT = 1000;
  type CatalogueProduct = {
    id: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    unit: string;
    price: number;
    category: { id: string; name: string } | null;
  };
  const [catalogueCount, catalogue] = published || isOwner
    ? await Promise.all([
        prisma.storefrontProduct.count({ where: { storeId: store.id, isPublished: true } }).catch(() => 0),
        prisma.storefrontProduct
          .findMany({
            where: { storeId: store.id, isPublished: true },
            orderBy: [{ categoryId: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
            take: CATALOGUE_LIMIT,
            select: {
              id: true,
              name: true,
              description: true,
              imageUrl: true,
              unit: true,
              price: true,
              category: { select: { id: true, name: true } },
            },
          })
          .catch(() => []),
      ])
    : ([0, [] as CatalogueProduct[]] as [number, CatalogueProduct[]]);
  const products = catalogue;

  // The sections of the catalogue, in the order the products arrived.
  const sections: { key: string; title: string; items: CatalogueProduct[] }[] = [];
  for (const product of products) {
    const key = product.category?.id ?? "more";
    const title = product.category?.name ?? "More from this store";
    const existing = sections.find((section) => section.key === key);
    if (existing) existing.items.push(product);
    else sections.push({ key, title, items: [product] });
  }

  const structuredData = published
    ? {
        "@context": "https://schema.org",
        "@type": "Store",
        name: store.name,
        url: productUrl(`/store/${store.slug}`),
        ...(store.description ? { description: store.description } : {}),
        ...(store.logoUrl ? { image: store.logoUrl } : {}),
        ...(store.phone ? { telephone: store.phone } : {}),
        address: {
          "@type": "PostalAddress",
          addressCountry: "EG",
          ...(store.city ? { addressLocality: store.city } : {}),
          ...(store.address ? { streetAddress: store.address } : {}),
        },
        ...(products.length
          ? {
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: `Products · ${store.name}`,
                itemListElement: products.slice(0, 24).map((product) => ({
                  "@type": "Offer",
                  itemOffered: { "@type": "Product", name: product.name },
                  price: product.price,
                  priceCurrency: "EGP",
                })),
              },
            }
          : {}),
      }
    : null;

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
              <input type="search" name="q" placeholder="Search stores" aria-label="Search stores" />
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
          </nav>
        </div>
      </header>

      <ScrollReveal />
      <main className="gx-public-main">
        {!published ? (
          <div className="gx-alert gx-alert-warn" style={{ marginBottom: "var(--s-3)" }}>
            Preview: this store is not published yet and customers cannot see it. You are seeing this page because you own the store.
          </div>
        ) : null}

        <section>
          <Card as="article">
            <div className="gx-store-card" data-reveal>
              <span
                className="gx-store-logo"
                style={store.themePrimary ? { background: store.themePrimary, color: "#fff" } : undefined}
              >
                {store.logoUrl ? <img src={store.logoUrl} alt="" width={44} height={44} /> : store.name.slice(0, 1)}
              </span>
              <span className="gx-store-body">
                <h1 className="gx-store-name">{store.name}</h1>
                <span className="gx-store-meta">{[store.city, store.address].filter(Boolean).join(" · ") || "Egypt"}</span>
                {store.description ? <span className="gx-store-desc">{store.description}</span> : null}
              </span>
              {store.idVerifiedAt ? <Chip tone="ok">Verified store</Chip> : null}
              <Chip tone={published ? "ok" : "warn"}>{published ? "Open" : "Not published"}</Chip>
            </div>
            {store.whatsapp ? (
              <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
                <a
                  className="gx-btn gx-btn-secondary"
                  href={`https://wa.me/2${store.whatsapp.replace(/^0/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="phone" size={18} /> Store WhatsApp
                </a>
              </div>
            ) : null}
          </Card>
        </section>

        <section>
          <div className="gx-row-head" data-reveal>
            <h2>Store products</h2>
            {products.length ? (
              <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                {catalogueCount} {catalogueCount === 1 ? "product" : "products"}
              </span>
            ) : null}
          </div>
          {sections.length > 1 ? (
            <nav aria-label="Product sections" className="gx-cat-strip" style={{ marginBottom: "var(--s-3)" }}>
              {sections.map((section) => (
                <a key={section.key} href={`#section-${section.key}`} className="gx-cat">
                  {section.title}
                </a>
              ))}
            </nav>
          ) : null}
          {products.length === 0 ? (
            <Card>
              <EmptyState
                icon="store"
                title="This store has not published its products yet"
                body="When the owner publishes the product list, it appears here with prices and ordering."
                action={<Button href="/search" variant="secondary">Browse other stores</Button>}
              />
            </Card>
          ) : (
            <div style={{ display: "grid", gap: "var(--s-5)" }}>
              {sections.map((section) => (
                <div key={section.key} id={`section-${section.key}`}>
                  <h3 style={{ fontSize: "var(--text-lg)", fontWeight: 800, marginBottom: "var(--s-3)" }}>{section.title}</h3>
                  <div className="gx-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "var(--s-3)" }}>
                    {section.items.map((product) => (
                <Card key={product.id} as="article">
                  {/* A product has its own page, so the card is a link to it: the
                      whole tile is tappable instead of a price with no way in. */}
                  <a
                    href={`/product/${product.id}`}
                    style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)", textDecoration: "none" }}
                  >
                    <ProductThumb src={product.imageUrl} name={product.name} store={store.name} />
                    <strong style={{ fontSize: "var(--text-sm)" }}>{product.name}</strong>
                    {product.description ? (
                      <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", display: "block" }}>
                        {product.description.slice(0, 80)}
                      </span>
                    ) : null}
                    <span style={{ fontWeight: 800 }}>EGP {product.price}</span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{product.unit}</span>
                  </a>
                  {published ? (
                    <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
                      <AddToCart productId={product.id} price={product.price} name={product.name} label="Add to cart" className="gx-btn gx-btn-secondary" />
                    </div>
                  ) : null}
                </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {catalogueCount > products.length ? (
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginTop: "var(--s-3)" }}>
              Showing the first {products.length} of {catalogueCount} products. Use search to find a specific one.
            </p>
          ) : null}
        </section>
      </main>

      <footer className="gx-public-foot">
        <span>Togarya · The Egyptian store marketplace</span>
        <Link href="/terms">Terms and conditions</Link>
      </footer>

      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      ) : null}
    </div>
  );
}
