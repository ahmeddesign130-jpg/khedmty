import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Button, Card, Chip, EmptyState } from "@/components/ui/primitives";
import { PUBLIC_STORE } from "@/lib/public-store";
import { ProductThumb } from "@/components/product-thumb";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "البحث | تجاري",
  description: "ابحث عن منتج أو متجر في تجاري: أسعار المنتجات المنشورة ومتاجرها المتاحة للطلب.",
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
    stores = await prisma.store.findMany({
      where: {
        ...PUBLIC_STORE,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { city: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: newestFirst ? { createdAt: "desc" } : { name: "asc" },
      take: 48,
      select: { id: true, slug: true, name: true, description: true, city: true, logoUrl: true, themePrimary: true },
    });
  } catch {
    stores = [];
  }

  // A shopper types what they want to buy, not the name of a shop. Products are
  // matched by their own name and description, and only from a store the public
  // may see, so a test or unpublished shop cannot surface here.
  let products: ProductRow[] = [];
  if (q) {
    try {
      products = await prisma.storefrontProduct.findMany({
        where: {
          isPublished: true,
          store: PUBLIC_STORE,
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: { id: true, name: true, price: true, unit: true, imageUrl: true, store: { select: { name: true, slug: true } } },
      });
    } catch {
      products = [];
    }
  }

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <header className="gx-public-head">
        <div className="gx-public-bar">
          <Link href="/" className="gx-brand" aria-label="تجاري">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>تجاري</span>
          </Link>
          <form className="gx-public-search" action="/search" method="GET">
            <label className="gx-search">
              <Icon name="search" size={18} />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="ابحث عن منتج أو متجر"
                aria-label="ابحث عن متجر"
              />
            </label>
            <button type="submit" className="gx-btn gx-btn-primary gx-search-go" aria-label="ابحث">
              <Icon name="search" size={18} />
            </button>
          </form>
          <nav className="gx-public-links" aria-label="حسابك">
            <Link href="/account" className="gx-public-link">
              <Icon name="users" size={18} />
              <span>حسابي</span>
            </Link>
            <Link href="/orders" className="gx-public-link">
              <Icon name="receipt" size={18} />
              <span>طلباتي</span>
            </Link>
          </nav>
        </div>
        <div className="gx-cat-strip">
          <Link href="/search" className="gx-cat">كل المتاجر</Link>
          <Link href="/search?sort=new" className="gx-cat">وصل حديثًا</Link>
        </div>
      </header>

      <main className="gx-public-main">
        {q ? (
          <section>
            <div className="gx-row-head">
              <h1>منتجات تطابق «{q}»</h1>
              <span className="gx-link">{products.length ? `${products.length} منتج` : ""}</span>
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
                      <span style={{ fontWeight: 800 }}>{product.price} ج.م</span>
                      <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                        {product.unit} · {product.store.name}
                      </span>
                    </a>
                  </Card>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>لا منتج بهذا الاسم. جرّب كلمة أخرى، أو ابحث في المتاجر تحت.</p>
            )}
          </section>
        ) : null}

        <section>
          <div className="gx-row-head">
            <h1>{q ? `متاجر تطابق «${q}»` : "كل المتاجر"}</h1>
            <span className="gx-link">{stores.length ? `${stores.length} متجر` : ""}</span>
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
                      <span className="gx-store-meta">{store.city || "مصر"}</span>
                      {store.description ? <span className="gx-store-desc">{store.description}</span> : null}
                    </span>
                    <Chip tone="ok">مفتوح</Chip>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon="store"
                title={q ? "لا يوجد متجر بهذا الاسم" : "لا توجد متاجر منشورة بعد"}
                body={
                  q
                    ? "جرّب اسمًا آخر، أو تصفح كل المتاجر المنشورة."
                    : "أول متجر يُعتمد من الإدارة يظهر هنا مباشرة. إن كنت صاحب متجر، افتح متجرك وأكمل الاشتراك ليظهر للعملاء."
                }
                action={
                  q ? (
                    <Button href="/search" variant="secondary">كل المتاجر</Button>
                  ) : (
                    <Button href="/open-store" variant="secondary">افتح متجرك</Button>
                  )
                }
              />
            </Card>
          )}
        </section>
      </main>

      <footer className="gx-public-foot">
        <span>تجاري · سوق المتاجر المصرية</span>
        <Link href="/terms">الشروط والأحكام</Link>
      </footer>
    </div>
  );
}
