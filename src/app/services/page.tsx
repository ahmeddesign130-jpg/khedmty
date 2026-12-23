import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Button, Card, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Services | Togarya",
  description: "Services from approved providers on Togarya: read the service and its price, then order it from its page.",
};

type ServiceRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  provider: { displayName: string };
};

/**
 * The public services list.
 *
 * Services are a real part of the platform: a provider publishes one, the office
 * approves it, and a customer orders it from its own page. The link in the phone
 * menu used to land on the store search instead, so this page says what the
 * platform actually offers and what it costs.
 */
export default async function ServicesPage() {
  let services: ServiceRow[] = [];
  try {
    services = await prisma.service.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 48,
      select: { id: true, title: true, description: true, category: true, price: true, provider: { select: { displayName: true } } },
    });
  } catch {
    services = [];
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
              <input type="search" name="q" placeholder="Search products or stores" aria-label="Search products or stores" />
            </label>
            <button type="submit" className="gx-btn gx-btn-primary gx-search-go" aria-label="Search">
              <Icon name="search" size={18} />
            </button>
          </form>
        </div>
        <div className="gx-cat-strip">
          <Link href="/search" className="gx-cat">All stores</Link>
          <Link href="/services" className="gx-cat" aria-current="page">Services</Link>
        </div>
      </header>

      <main className="gx-public-main">
        <section>
          <div className="gx-row-head">
            <h1>Services</h1>
            <span className="gx-link">{services.length ? `${services.length} services` : ""}</span>
          </div>
          {services.length ? (
            <div className="gx-store-grid">
              {services.map((service) => (
                <Card key={service.id} as="article">
                  <Link href={`/services/${service.id}`} className="gx-store-card" style={{ alignItems: "flex-start" }}>
                    <span className="gx-store-logo" style={{ background: "var(--accent-soft)", color: "var(--accent-text)" }}>
                      <Icon name="box" size={22} />
                    </span>
                    <span className="gx-store-body">
                      <span className="gx-store-name">{service.title}</span>
                      <span className="gx-store-meta">{service.category} · {service.provider.displayName}</span>
                      <span className="gx-store-desc">{service.description.slice(0, 90)}</span>
                      <span style={{ fontWeight: 800 }}>EGP {service.price}</span>
                    </span>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon="briefcase"
                title="No approved services yet"
                body="A service appears here once a provider publishes it and the team approves it. You can browse the stores in the meantime."
                action={<Button href="/search" variant="secondary">Browse stores</Button>}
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
