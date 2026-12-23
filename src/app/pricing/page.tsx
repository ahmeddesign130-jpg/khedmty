import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button, Card } from "@/components/ui/primitives";
import { DEFAULT_PLANS } from "@/lib/merchant-onboarding";
import { MerchantHeader } from "@/components/merchant-header";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Store subscription · Togarya for merchants",
  description: "Store subscription plans on Togarya: monthly and yearly, and what the merchant gets for the subscription.",
};

type Plan = { id: string; name: string; price: number; months: number };

const INCLUDED = [
  "A store page in your name that customers know",
  "A product catalogue with photos and prices",
  "Receive orders and track them",
  "A cashier point of sale on the same products",
  "Sales and stock reports",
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
    <div className="gx-shell gx-market" dir="ltr">
      <div className="gx-mesh" aria-hidden="true" />
      <main className="gx-public-main">
        <MerchantHeader />
        <section>
          <div className="gx-row-head">
            <h1>Store subscription</h1>
          </div>
          <Card>
            <div style={{ padding: "var(--s-4)" }}>
              <p style={{ color: "var(--ink-muted)", lineHeight: 1.9 }}>
                A store on Togarya runs on a subscription. You pay it, the team reviews the transfer, and after approval your store appears to customers.
              </p>
              <div className="gx-store-grid" style={{ marginTop: "var(--s-4)" }}>
                {plans.map((plan) => (
                  <div key={plan.id} className="gx-card" style={{ padding: "var(--s-4)" }}>
                    <strong style={{ fontSize: "var(--text-lg)" }}>{plan.name}</strong>
                    <p style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginTop: 6 }}>EGP {plan.price}</p>
                    <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      {plan.months === 1 ? "For one month" : `For ${plan.months} months`}
                      {plan.months > 1 ? ` · EGP ${Math.round(plan.price / plan.months)} a month` : ""}
                    </p>
                  </div>
                ))}
              </div>
              <h2 style={{ fontSize: "var(--text-md)", fontWeight: 800, marginTop: "var(--s-5)" }}>What you get</h2>
              <ul style={{ marginTop: "var(--s-2)", paddingInlineStart: 20, color: "var(--ink-muted)", lineHeight: 2 }}>
                {INCLUDED.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div style={{ marginTop: "var(--s-4)" }}>
                <Button href="/open-store">Open your store</Button>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <footer className="gx-public-foot">
        <span>Togarya · The Egyptian store marketplace</span>
        <Link href="/terms">Terms and conditions</Link>
      </footer>
    </div>
  );
}
