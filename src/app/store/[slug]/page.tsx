import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Button, Card, Chip, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

/**
 * A published store, as a customer sees it. The store's catalogue appears here
 * once the merchant publishes one; until then the page says that plainly instead
 * of showing products that cannot be bought.
 */
export default async function StorePage({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  const { slug } = (await Promise.resolve(params)) as { slug: string };

  let store: {
    slug: string;
    name: string;
    description: string | null;
    city: string | null;
    address: string | null;
    phone: string | null;
    logoUrl: string | null;
    themePrimary: string | null;
  } | null = null;
  try {
    store = await prisma.store.findFirst({
      where: { slug, status: "ACTIVE" },
      select: {
        slug: true,
        name: true,
        description: true,
        city: true,
        address: true,
        phone: true,
        logoUrl: true,
        themePrimary: true,
      },
    });
  } catch {
    store = null;
  }

  if (!store) notFound();

  return (
    <div className="gx-shell gx-market" dir="rtl">
      <div className="gx-mesh" aria-hidden="true" />
      <header className="gx-public-head">
        <div className="gx-public-bar">
          <Link href="/" className="gx-brand" aria-label="تجاري">
            <span className="gx-brand-mark">ت</span>
            <span>تجاري</span>
          </Link>
          <form className="gx-public-search" action="/search" method="GET">
            <label className="gx-search">
              <Icon name="search" size={18} />
              <input type="search" name="q" placeholder="ابحث عن متجر" aria-label="ابحث عن متجر" />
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
          </nav>
        </div>
      </header>

      <main className="gx-public-main">
        <section>
          <Card as="article">
            <div className="gx-store-card">
              <span
                className="gx-store-logo"
                style={store.themePrimary ? { background: store.themePrimary, color: "#fff" } : undefined}
              >
                {store.logoUrl ? <img src={store.logoUrl} alt="" width={44} height={44} /> : store.name.slice(0, 1)}
              </span>
              <span className="gx-store-body">
                <h1 className="gx-store-name">{store.name}</h1>
                <span className="gx-store-meta">{[store.city, store.address].filter(Boolean).join(" · ") || "مصر"}</span>
                {store.description ? <span className="gx-store-desc">{store.description}</span> : null}
              </span>
              <Chip tone="ok">مفتوح</Chip>
            </div>
          </Card>
        </section>

        <section>
          <div className="gx-row-head">
            <h2>منتجات المتجر</h2>
          </div>
          <Card>
            <EmptyState
              icon="store"
              title="لم ينشر المتجر منتجاته بعد"
              body="عندما ينشر صاحب المتجر قائمة منتجاته تظهر هنا مباشرة مع الأسعار وإمكانية الطلب."
              action={<Button href="/search" variant="secondary">تصفح متاجر أخرى</Button>}
            />
          </Card>
        </section>
      </main>

      <footer className="gx-public-foot">
        <span>تجاري · سوق المتاجر المصرية</span>
        <Link href="/terms">الشروط والأحكام</Link>
      </footer>
    </div>
  );
}
