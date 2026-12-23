import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button, Card } from "@/components/ui/primitives";
import { DEFAULT_PLANS } from "@/lib/merchant-onboarding";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "الاشتراك | تجاري",
  description: "خطط اشتراك المتجر على تجاري: الشهري والسنوي، وما يحصل عليه التاجر مقابل الاشتراك.",
};

type Plan = { id: string; name: string; price: number; months: number };

const INCLUDED = [
  "صفحة متجر باسمك يعرفها العملاء",
  "كتالوج منتجات بالصور والأسعار",
  "استقبال الطلبات ومتابعتها",
  "نقطة بيع للكاشير على نفس المنتجات",
  "تقارير المبيعات والمخزون",
];

/**
 * What a shop costs. Read-only: it shows the plans the payment step offers, and
 * never the transfer destination, which belongs to the step where the merchant is
 * actually paying.
 */
export default async function PricingPage() {
  let plans: Plan[] = [];
  try {
    plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, price: true, months: true },
    });
  } catch {
    plans = [];
  }
  if (!plans.length) {
    plans = DEFAULT_PLANS.map((plan) => ({ id: plan.name, name: plan.name, price: plan.price, months: plan.months }));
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
        </div>
        <div className="gx-cat-strip">
          <Link href="/search" className="gx-cat">كل المتاجر</Link>
          <Link href="/pricing" className="gx-cat" aria-current="page">الاشتراك</Link>
        </div>
      </header>

      <main className="gx-public-main">
        <section>
          <div className="gx-row-head">
            <h1>اشتراك المتجر</h1>
          </div>
          <Card>
            <div style={{ padding: "var(--s-4)" }}>
              <p style={{ color: "var(--ink-muted)", lineHeight: 1.9 }}>
                المتجر على تجاري باشتراك. تدفع الاشتراك، تراجع الإدارة التحويل، وبعد الموافقة يظهر متجرك للعملاء.
              </p>
              <div className="gx-store-grid" style={{ marginTop: "var(--s-4)" }}>
                {plans.map((plan) => (
                  <div key={plan.id} className="gx-card" style={{ padding: "var(--s-4)" }}>
                    <strong style={{ fontSize: "var(--text-lg)" }}>{plan.name}</strong>
                    <p style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginTop: 6 }}>{plan.price} ج.م</p>
                    <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      {plan.months === 1 ? "لمدة شهر" : `لمدة ${plan.months} شهر`}
                      {plan.months > 1 ? ` · ${Math.round(plan.price / plan.months)} ج.م في الشهر` : ""}
                    </p>
                  </div>
                ))}
              </div>
              <h2 style={{ fontSize: "var(--text-md)", fontWeight: 800, marginTop: "var(--s-5)" }}>إيه اللي بتاخده</h2>
              <ul style={{ marginTop: "var(--s-2)", paddingInlineStart: 20, color: "var(--ink-muted)", lineHeight: 2 }}>
                {INCLUDED.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div style={{ marginTop: "var(--s-4)" }}>
                <Button href="/open-store">افتح متجرك</Button>
              </div>
            </div>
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
