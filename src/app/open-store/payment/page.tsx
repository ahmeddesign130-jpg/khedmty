import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensurePlans, transferDestination } from "@/lib/merchant-onboarding";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";
import { Icon } from "@/components/ui/icon";
import { Alert } from "@/components/ui/primitives";
import PaymentStep from "./PaymentStep";
import "./payment.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Store subscription payment | Togarya", robots: { index: false, follow: false } };

/**
 * The merchant's payment screen: the plan, the transfer, the receipt.
 *
 * It is the second of three steps and it never promises the store is live. What
 * the screen shows depends on where the store actually is in the queue: unpaid,
 * receipt under review, or a receipt that came back with a reason. Each state
 * comes from the rows, not from a guess about what the merchant meant to do.
 */
export default async function StorePaymentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/open-store/payment");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, subscriptionExpiresAt: true, whatsapp: true, address: true },
  });
  if (store?.status === "ACTIVE") redirect("/open-store/status");

  const [plans, destination, payments] = await Promise.all([
    ensurePlans(),
    transferDestination(),
    prisma.storePayment.findMany({
      where: { OR: [{ userId: user.id }, ...(store ? [{ storeId: store.id }] : [])] },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        planName: true,
        amount: true,
        monthsGranted: true,
        status: true,
        reference: true,
        receiptUrl: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
      },
    }),
  ]);

  // Paid and approved, but no store yet: that is the details step, not this one.
  if (!store && payments.some((payment) => payment.status === "APPROVED")) {
    redirect("/open-store/details");
  }

  const pending = payments.find((payment) => payment.status === "PENDING") ?? null;
  const rejected = payments.find((payment) => payment.status === "REJECTED") ?? null;
  const approved = payments.find((payment) => payment.status === "APPROVED") ?? null;

  const storeState: { title: string; body: string; tone: "ok" | "warn" | "error" } | null = !store
    ? null
    : store.status === "SUSPENDED"
      ? {
          title: "Your store is suspended",
          body: "The suspension comes from the Togarya team, and paying the subscription does not lift it on its own. Talk to the team before transferring, so you do not pay twice for the same problem.",
          tone: "error",
        }
      : store.status === "EXPIRED"
        ? {
            title: "Your subscription has ended",
            body: "Your store is not visible to customers. Renew the subscription and upload the receipt; once we review it the store comes back.",
            tone: "warn",
          }
        : null;

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main pay-wrap">
        <header className="pay-top gx-page-bar">
          <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={30} height={30} />
            <span>Togarya for merchants</span>
          </Link>
          <ol className="pay-steps">
            <li className="pay-step" data-state="done">
              <span className="pay-step-dot" aria-hidden="true">✓</span>
              Store details
            </li>
            <li className="pay-step" data-state="current">
              <span className="pay-step-dot" aria-hidden="true">2</span>
              Payment
            </li>
            <li className="pay-step">
              <span className="pay-step-dot" aria-hidden="true">3</span>
              Review
            </li>
          </ol>
        </header>

        <section className="gx-card pay-hero">
          <span className="pay-kicker">Step 2 of 3 · Paying the store subscription</span>
          <h1>Subscription · {store?.name ?? "Your store"}</h1>
          <p>
            Choose a plan, transfer the amount to the wallet and upload the receipt photo. The team reviews the transfer and activates the store,
            and that is what makes the store appear to customers.
          </p>
          <ul className="pay-facts">
            <li className="pay-fact"><Icon name="wallet" size={16} /> Transfer to {destination.label}</li>
            <li className="pay-fact"><Icon name="receipt" size={16} /> A person reviews the receipt</li>
            <li className="pay-fact"><Icon name="store" size={16} /> The store only appears after approval</li>
          </ul>
        </section>

        {storeState ? (
          <Alert tone={storeState.tone}>
            <strong>{storeState.title}.</strong> {storeState.body}
          </Alert>
        ) : null}

        {pending ? (
          <section className="gx-card pay-state" aria-labelledby="pay-state-title">
            <div className="pay-state-head">
              <span className="gx-chip gx-chip-warn">Awaiting review</span>
              <h2 id="pay-state-title">Your receipt arrived and you are in the queue</h2>
            </div>
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              You do not need to do anything else. We review the transfer and activate the store, and if there is a problem with the receipt we write the reason here.
            </p>
            <ol className="pay-track">
              <li data-state="done"><Icon name="check" size={16} /> Choose a plan</li>
              <li data-state="done"><Icon name="check" size={16} /> Transfer and upload the receipt</li>
              <li data-state="current"><Icon name="receipt" size={16} /> The team reviews</li>
              <li>The store goes live</li>
            </ol>
            <div className="pay-state-grid">
              <div className="pay-state-cell">
                <span>Plan</span>
                <strong>{pending.planName} · {pending.monthsGranted === 12 ? "12 months" : `${pending.monthsGranted} months`}</strong>
              </div>
              <div className="pay-state-cell">
                <span>Amount</span>
                <strong>{formatMoney(pending.amount)}</strong>
              </div>
              <div className="pay-state-cell">
                <span>Reference number</span>
                <strong>{pending.reference || "Not given"}</strong>
              </div>
              <div className="pay-state-cell">
                <span>Sent at</span>
                <strong>{formatDateTime(pending.createdAt)}</strong>
              </div>
            </div>
            <div>
              <Link href="/open-store/status" className="gx-btn gx-btn-secondary">
                Track the status
              </Link>
            </div>
          </section>
        ) : (
          <>
            {rejected ? (
              <Alert tone="error">
                <strong>The last receipt was rejected.</strong> {rejected.reviewNote || "No reason was written."}{" "}
                Upload the right transfer receipt again, and do not change the amount.
              </Alert>
            ) : null}
            {approved ? (
              <Alert tone="warn">
                You already have an accepted payment ({approved.planName} · {formatMoney(approved.amount)}). If the store is still not visible, talk to the team
                before transferring again.
              </Alert>
            ) : null}
            <PaymentStep plans={plans} destination={destination} storeName={store?.name ?? "Your store"} />
          </>
        )}
      </div>
    </main>
  );
}
