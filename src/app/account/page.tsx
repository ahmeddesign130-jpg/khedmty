import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/ui/icon";
import { Card, CardHead, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";
export const metadata = { title: "حسابي | تجاري", robots: { index: false, follow: false } };

const ROLE: Record<string, string> = {
  CUSTOMER: "عميل",
  PROVIDER: "مزوّد خدمة",
  MERCHANT: "تاجر",
  STORE_MANAGER: "مدير متجر",
  CASHIER: "كاشير",
  SUPER_ADMIN: "إدارة المنصة",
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
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main gx-account" style={{ maxWidth: 720, margin: "0 auto", padding: "var(--s-4) var(--s-4) 96px" }}>
        <div className="gx-account-brand" style={{ display: "flex", alignItems: "center", marginBottom: "var(--s-3)" }}>
          <Link href="/" className="gx-brand" aria-label="تجاري">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>تجاري</span>
          </Link>
        </div>

        <PageTitle title="حسابي" subtitle="بياناتك على تجاري، وما يمكنك الوصول إليه." />

        <Card>
          <CardHead title="البيانات" />
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <div><strong>{account.displayName}</strong></div>
            <div dir="ltr" style={{ color: "var(--ink-muted)" }}>{account.email}</div>
            <div>نوع الحساب: {ROLE[account.role] ?? account.role}</div>
          </div>
        </Card>

        <Card>
          <CardHead title="الوصول السريع" />
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <Link className="gx-link" href="/orders"><Icon name="receipt" size={16} /> طلباتي</Link>
            {account.store ? (
              <Link className="gx-link" href="/merchant/products"><Icon name="store" size={16} /> متجري: {account.store.name}</Link>
            ) : (
              <Link className="gx-link" href="/open-store"><Icon name="store" size={16} /> افتح متجرك</Link>
            )}
            <Link className="gx-link" href="/"><Icon name="search" size={16} /> تصفح المتاجر</Link>
            <Link className="gx-link" href="/settings"><Icon name="settings" size={16} /> الإعدادات</Link>
          </div>
        </Card>

        {/* The account tab leads here, so signing out has to be here too: it is
            the first place a person looks for it. */}
        <Card>
          <CardHead title="تسجيل الخروج" />
          <div style={{ padding: "var(--s-3)" }}>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-2)" }}>
              يقفل جلستك على هذا الجهاز ويرجعك للصفحة الرئيسية كزائر.
            </p>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="gx-btn gx-btn-secondary" style={{ width: "100%" }}>
                تسجيل الخروج من الحساب
              </button>
            </form>
          </div>
        </Card>
      </div>
    </main>
  );
}
