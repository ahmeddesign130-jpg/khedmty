import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account | Togarya", robots: { index: false, follow: false } };

const ROLE: Record<string, string> = {
  CUSTOMER: "Customer",
  PROVIDER: "Service provider",
  MERCHANT: "Merchant",
  STORE_MANAGER: "Store manager",
  CASHIER: "Cashier",
  SUPER_ADMIN: "Platform team",
};

/**
 * A customer's own account.
 *
 * A signed-out visitor is sent to the normal sign-in and brought back here
 * afterwards, never to the till and never with a cashier's error message.
 */
export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { email: true, displayName: true, role: true, createdAt: true, store: { select: { slug: true, name: true, status: true } } },
  });
  if (!account) redirect("/login?next=/account");

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main gx-account" style={{ maxWidth: 720, margin: "0 auto", padding: "var(--s-4) var(--s-4) 96px" }}>
        <div className="gx-account-brand" style={{ display: "flex", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/" className="gx-brand" aria-label="Togarya">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>Togarya</span>
          </Link>
        </div>

        <PageTitle title="My account" subtitle="Your details on Togarya, and what you can reach." />

        <Card>
          <CardHead title="Details" />
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <div><strong>{account.displayName}</strong></div>
            <div dir="ltr" style={{ color: "var(--ink-muted)" }}>{account.email}</div>
            <div>Account type: {ROLE[account.role] ?? account.role}</div>
          </div>
        </Card>

        <Card>
          <CardHead title="Quick access" />
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <Link className="gx-link" href="/orders"><Icon name="receipt" size={16} /> My orders</Link>
            {account.store ? (
              <Link className="gx-link" href="/merchant/products"><Icon name="store" size={16} /> My store: {account.store.name}</Link>
            ) : (
              <Link className="gx-link" href="/open-store"><Icon name="store" size={16} /> Open your store</Link>
            )}
            <Link className="gx-link" href="/"><Icon name="search" size={16} /> Browse stores</Link>
            <Link className="gx-link" href="/settings"><Icon name="settings" size={16} /> Settings</Link>
          </div>
        </Card>

        {/* The account tab leads here, so signing out has to be here too: it is
            the first place a person looks for it. */}
        <Card>
          <CardHead title="Sign out" />
          <div style={{ padding: "var(--s-3)" }}>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-2)" }}>
              Closes your session on this device and returns you to the homepage as a guest.
            </p>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="gx-btn gx-btn-secondary" style={{ width: "100%" }}>
                Sign out of the account
              </button>
            </form>
          </div>
        </Card>
      </div>
    </main>
  );
}
