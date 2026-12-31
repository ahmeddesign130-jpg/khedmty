import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Refunds by hand | Togarya", robots: { index: false, follow: false } };

/**
 * Money that has to go back, and nothing that pretends to send it.
 *
 * There is no payment provider connected, so the platform cannot move a pound. An
 * order paid by wallet whose delivery was refused leaves the money with the
 * merchant, and the only honest thing the system can do is record the transfer the
 * owner makes himself, with the reference he sent it on. This screen is that
 * record: it never claims a refund happened because a button was pressed.
 */
async function recordRefund(formData: FormData) {
  "use server";
  const owner = await requireAdmin("ORDERS");
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ORDER_REFUND_RECORD"), { limit: 30, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/refunds?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const orderId = String(formData.get("orderId") || "");
  const amount = Number(formData.get("amount") || 0);
  const method = String(formData.get("method") || "").trim();
  const reference = String(formData.get("reference") || "").trim();
  const note = String(formData.get("note") || "").trim();

  const order = await prisma.storeOrder.findUnique({
    where: { id: orderId },
    select: { id: true, orderNo: true, paymentMethod: true, total: true },
  });
  if (!order) redirect(`/admin/refunds?error=${encodeURIComponent("That order does not exist.")}`);
  if (!Number.isFinite(amount) || amount <= 0) {
    redirect(`/admin/refunds?error=${encodeURIComponent("Write the amount that was actually sent back.")}`);
  }
  if (!method || reference.length < 3) {
    redirect(`/admin/refunds?error=${encodeURIComponent("Write how it was sent and the reference number.")}`);
  }

  await prisma.orderMoneyEvent.create({
    data: {
      orderId: order.id,
      kind: "REFUNDED_MANUALLY",
      amount,
      toParty: "CUSTOMER",
      method,
      reference,
      actorId: owner.id,
      note: note || null,
    },
  });
  await prisma.storeOrder.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
  await recordAudit({
    actorId: owner.id,
    action: "ORDER_REFUNDED_MANUALLY",
    targetType: "ORDER",
    targetId: order.id,
    details: { orderNo: order.orderNo, amount, method, reference },
  });
  revalidatePath("/admin/refunds");
  redirect(`/admin/refunds?ok=${encodeURIComponent("Recorded. The money was sent by you, and this is the note that says so.")}`);
}

export default async function AdminRefunds({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const owner = await requireAdmin("ORDERS");
  const { ok, error } = await searchParams;

  // Only orders paid by something other than cash can need a refund: in a cash
  // sale the money never reached the platform in the first place.
  const orders = await prisma.storeOrder.findMany({
    where: { paymentMethod: { not: "CASH" } },
    orderBy: { placedAt: "desc" },
    take: 40,
    select: {
      id: true, orderNo: true, status: true, total: true, deliveryFee: true, paymentMethod: true, placedAt: true,
      store: { select: { name: true } },
      moneyEvents: { select: { id: true, kind: true, amount: true, reference: true, createdAt: true } },
    },
  });

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Refunds by hand" subtitle="Money the platform cannot send itself, and the record of what was sent." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {ok ? <Alert tone="ok">{ok}</Alert> : null}

      <Card>
        <CardHead title="How this works" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
          There is no payment provider connected, so nothing here sends money. When a wallet payment has to go back — the customer refused the
          delivery, or the store was removed — you send it yourself and record it here with the reference you used. The order then reads as returned
          with your note on it, and the customer is not told the platform refunded them when it did not.
        </p>
      </Card>

      <Card>
        <CardHead title="Orders paid by wallet or online" />
        {orders.length === 0 ? (
          <EmptyState icon="wallet" title="No online orders yet" body="An order paid by wallet or online appears here, with its refund record." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {orders.map((order) => {
              const refunded = order.moneyEvents.find((event) => event.kind === "REFUNDED_MANUALLY");
              return (
                <div key={order.id} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-2) 0", borderBottom: "1px solid var(--line-soft)" }}>
                  <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{order.orderNo}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{order.store.name}</span>
                    <Chip tone={order.status === "REFUNDED" ? "ok" : "warn"}>{order.status}</Chip>
                    <span style={{ fontWeight: 800 }}>{formatMoney(order.total)}</span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{order.paymentMethod} · {formatDateTimeLatin(order.placedAt)}</span>
                  </div>
                  {refunded ? (
                    <Alert tone="ok">
                      Refunded by hand: {refunded.amount ? formatMoney(refunded.amount) : ""} on {refunded.reference} · {formatDateTimeLatin(refunded.createdAt)}
                    </Alert>
                  ) : (
                    <form action={recordRefund} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <input name="amount" type="number" min={1} required placeholder="Amount sent back" className="gx-input" style={{ flex: "0 1 150px" }} />
                      <input name="method" required placeholder="Method (InstaPay, wallet…)" className="gx-input" style={{ flex: "0 1 190px" }} />
                      <input name="reference" required placeholder="Reference number" className="gx-input" style={{ flex: "0 1 170px" }} />
                      <input name="note" placeholder="Note (optional)" className="gx-input" style={{ flex: "1 1 200px" }} />
                      <Button type="submit" variant="secondary">Record the refund I sent</Button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </Shell>
  );
}
