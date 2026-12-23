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
              <input type="search" name="q" placeholder="ابحث عن منتج أو متجر" aria-label="ابحث عن متجر" />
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

      <ScrollReveal />
      <main className="gx-public-main">
        <section className="gx-hero" data-reveal>
          <div className="gx-hero-copy">
            <h1>كل متاجر مدينتك في مكان واحد</h1>
            <p>اطلب من المتاجر الموثقة، وادفع عند الاستلام أو بالمحفظة.</p>
            <div className="gx-hero-actions">
              <Button href="/search">تسوّق الآن</Button>
              <Button href="/open-store" variant="secondary">افتح متجرك</Button>
            </div>
          </div>
          <div className="gx-hero-badges">
            <span className="gx-chip gx-chip-ok">متاجر موثقة</span>
            <span className="gx-chip gx-chip-info">الدفع عند الاستلام</span>
            <span className="gx-chip gx-chip-neutral">توصيل بنفس اليوم</span>
          </div>
        </section>

        <section>
          <div className="gx-row-head" data-reveal>
            <h2>متاجر على تجاري</h2>
            <Link href="/search" className="gx-link">كل المتاجر ←</Link>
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
                title="لا توجد متاجر منشورة بعد"
                body="أول متجر يُعتمد من الإدارة يظهر هنا مباشرة. إن كنت صاحب متجر، افتح متجرك وأكمل الاشتراك ليظهر للعملاء."
                action={<Button href="/open-store" variant="secondary">افتح متجرك</Button>}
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
