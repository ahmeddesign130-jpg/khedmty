import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";
import StoreLink from "@/components/store-link";
import { MerchantHeader } from "@/components/merchant-header";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { title: string; body: string }> = {
  PENDING_PAYMENT: { title: "Awaiting payment", body: "Choose a plan, transfer the amount and upload the receipt for review." },
  PENDING_REVIEW: { title: "Your receipt is under review", body: "We have the receipt. We review the transfer and activate the store; you can follow it from here at any time." },
  ACTIVE: { title: "Your store is live", body: "Your store is visible to customers now. You can add your products from the store dashboard." },
  SUSPENDED: { title: "The store is suspended", body: "Contact the Togarya team to find out why." },
  EXPIRED: { title: "Subscription ended", body: "Renew the subscription to bring the store back." },
};

export default async function StoreStatusPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, subscriptionExpiresAt: true },
  });
  if (!store) {
    // No store yet: the merchant is somewhere in the payment, not in a shop.
    const request = await prisma.storePayment.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { status: true, planName: true, amount: true, reviewNote: true, createdAt: true, storeId: true },
    });
    if (!request) redirect("/open-store/payment");
    if (request.status === "APPROVED" && !request.storeId) redirect("/open-store/details");
    return (
      <main dir="ltr" className="gx-shell gx-market">
        <div className="gx-mesh" aria-hidden="true" />
        <div className="gx-public-main">
          <div style={{ maxWidth: 760, margin: "0 auto" }}><MerchantHeader /></div>
          <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>Step 3 of 3</p>
            <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>
              {request.status === "PENDING" ? "Your receipt is under review" : request.status === "REJECTED" ? "The receipt was rejected" : "Your request is being handled"}
            </h1>
            <p style={{ color: "var(--ink-muted)" }}>
              {request.status === "PENDING"
                ? "We have the receipt. We review the transfer, and as soon as we approve you complete your store details here."
                : request.status === "REJECTED"
                  ? request.reviewNote || "Check the receipt and upload it again."
                  : "Review your request with the team."}
            </p>
            <p style={{ marginTop: "var(--s-2)" }}>{request.planName} · {formatMoney(request.amount)} · {formatDateTime(request.createdAt)}</p>
            {request.status === "REJECTED" ? (
              <Link href="/open-store/payment" className="gx-btn gx-btn-primary" style={{ marginTop: "var(--s-4)", display: "inline-block" }}>
                Upload a new receipt
              </Link>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  const payments = await prisma.storePayment.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, planName: true, amount: true, status: true, createdAt: true, reviewNote: true },
  });

  const state = STATUS[store.status] ?? STATUS.PENDING_PAYMENT;

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div style={{ maxWidth: 760, margin: "0 auto" }}><MerchantHeader /></div>
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>Step 3 of 3</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>{state.title}</h1>
          <p style={{ color: "var(--ink-muted)" }}>{state.body}</p>
          {store.subscriptionExpiresAt ? (
            <p style={{ marginTop: "var(--s-2)" }}>Subscription ends: {formatDateTime(store.subscriptionExpiresAt)}</p>
          ) : null}

          {store.status === "PENDING_PAYMENT" ? (
            <Link href="/open-store/payment" className="gx-btn gx-btn-primary" style={{ marginTop: "var(--s-4)", display: "inline-block" }}>
              Complete the subscription
            </Link>
          ) : null}
          {store.status === "ACTIVE" ? (
            <div style={{ marginTop: "var(--s-4)" }}>
              <p style={{ margin: "0 0 var(--s-2)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                This is your store link. Send it to customers; it shows up in Google as usual.
              </p>
              <StoreLink slug={store.slug} />
            </div>
          ) : null}

          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 800, marginTop: "var(--s-5)" }}>Payments</h2>
          {payments.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>No payments yet.</p>
          ) : (
            <ul style={{ marginTop: "var(--s-2)", display: "grid", gap: "var(--s-2)" }}>
              {payments.map((payment) => (
                <li key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
                  <span>{payment.planName}</span>
                  <span>{formatMoney(payment.amount)}</span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{formatDateTime(payment.createdAt)}</span>
                  <span style={{ marginInlineStart: "auto", fontWeight: 700 }}>
                    {payment.status === "PENDING" ? "Under review" : payment.status === "APPROVED" ? "Accepted" : "Rejected"}
                  </span>
                  {payment.reviewNote ? <span style={{ width: "100%", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{payment.reviewNote}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
