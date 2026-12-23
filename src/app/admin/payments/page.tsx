import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { reviewServicePayment } from "@/lib/payment-review";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle, StatCard } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* Receipts, beyond the subscription queue: a customer who pays for a service
   order uploads a transfer receipt, and until this screen existed nobody could
   decide it — the order sat in "مراجعة الدفع" forever. The decision is made in
   one place, shared with the JSON route, so the rule cannot drift. */

const STORE_PAYMENT_LABEL: Record<string, string> = {
  PENDING: "Awaiting review",
  APPROVED: "معتمد",
  REJECTED: "مرفوض",
};

async function decide(formData: FormData) {
  "use server";
  const owner = await requireAdmin("PAYMENTS");

  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "SERVICE_PAYMENT_REVIEW"), { limit: 40, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/payments?error=${encodeURIComponent("محاولات كثيرة في وقت قصير، انتظر قليلاً.")}`);
  }

  const paymentId = String(formData.get("paymentId") || "");
  if (!paymentId) redirect(`/admin/payments?error=${encodeURIComponent("لم يُحدَّد الإيصال.")}`);
  const status = String(formData.get("status") || "") === "APPROVED" ? "APPROVED" : "REJECTED";
  const reviewNote = String(formData.get("reviewNote") || "");

  let message: string;
  let ok: boolean;
  try {
    const result = await reviewServicePayment({ paymentId, status, reviewNote, actorId: owner.id });
    ok = result.ok;
    message = result.message;
  } catch {
    ok = false;
    message = "حدث خطأ أثناء مراجعة الدفع، لم يُسجَّل أي قرار.";
  }

  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  redirect(ok ? `/admin/payments?ok=${encodeURIComponent(message)}` : `/admin/payments?error=${encodeURIComponent(message)}`);
}

export default async function AdminPayments({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const owner = await requireAdmin("PAYMENTS");
  const params = await searchParams;

  const [pending, decidedCounts, storeHistory] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PENDING_REVIEW" },
      orderBy: { createdAt: "asc" },
      take: 30,
      select: {
        id: true,
        amount: true,
        method: true,
        receiptUrl: true,
        createdAt: true,
        order: {
          select: {
            id: true,
            orderNo: true,
            total: true,
            status: true,
            customer: { select: { displayName: true, email: true } },
          },
        },
      },
    }),
    prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.storePayment.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { reviewedAt: "desc" },
      take: 25,
      select: {
        id: true,
        planName: true,
        amount: true,
        status: true,
        reviewedAt: true,
        reviewNote: true,
        store: { select: { name: true, slug: true } },
      },
    }),
  ]);

  const countOf = (status: string) => decidedCounts.find((row) => row.status === status)?._count._all ?? 0;

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle
        title="المدفوعات والإيصالات"
        subtitle="كل إيصال تحويل ينتظر قراراً، وسجل ما تم اعتماده أو رفضه."
      />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">{params.ok}</Alert> : null}

      <div className="gx-grid gx-grid-stats">
        <StatCard label="إيصالات بانتظار القرار" value={String(countOf("PENDING_REVIEW"))} icon="receipt" />
        <StatCard label="معتمدة" value={String(countOf("APPROVED"))} icon="check" />
        <StatCard label="Rejected" value={String(countOf("REJECTED"))} icon="alert" />
      </div>

      <Card>
        <CardHead title={`إيصالات طلبات الخدمات (${pending.length})`} />
        {pending.length === 0 ? (
          <EmptyState icon="check" title="لا إيصالات بانتظار القرار" body="كل إيصال تمت مراجعته." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {pending.map((payment) => {
              const amountMatches = payment.amount === payment.order.total;
              return (
                <div key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{payment.order.orderNo}</strong>
                    <span>{formatMoney(payment.amount)}</span>
                    <Chip tone={amountMatches ? "ok" : "danger"}>
                      {amountMatches ? "المبلغ مطابق" : `المبلغ لا يطابق إجمالي ${formatMoney(payment.order.total)}`}
                    </Chip>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      {payment.order.customer.displayName} · {payment.order.customer.email}
                    </span>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(payment.createdAt)}</span>
                    {payment.receiptUrl ? (
                      <a className="gx-link" href={`/api/admin/receipts/service/${payment.id}`} target="_blank" rel="noreferrer">Receipt</a>
                    ) : (
                      <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>لا صورة إيصال</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                    <form action={decide}>
                      <input type="hidden" name="paymentId" value={payment.id} />
                      <input type="hidden" name="status" value="APPROVED" />
                      <Button type="submit" disabled={!amountMatches}>اعتماد الدفع</Button>
                    </form>
                    <form action={decide} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center", flex: "1 1 320px" }}>
                      <input type="hidden" name="paymentId" value={payment.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <input
                        name="reviewNote"
                        placeholder="سبب الرفض (مطلوب)"
                        aria-label="سبب الرفض"
                        style={{ flex: "1 1 180px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
                      />
                      <Button type="submit" variant="secondary">رفض</Button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="آخر قرارات اشتراكات المتاجر" />
        {storeHistory.length === 0 ? (
          <EmptyState icon="store" title="لا قرارات بعد" body="كل قرار على إيصال اشتراك يظهر هنا بتاريخه وسببه." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {storeHistory.map((payment) => (
              <div key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{payment.store?.name ?? "طلب اشتراك (متجر لسه مش موجود)"}</strong>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{payment.planName}</span>
                <span>{formatMoney(payment.amount)}</span>
                <Chip tone={payment.status === "APPROVED" ? "ok" : "danger"}>{STORE_PAYMENT_LABEL[payment.status] ?? payment.status}</Chip>
                {payment.reviewNote ? (
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{payment.reviewNote}</span>
                ) : null}
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                  {payment.reviewedAt ? formatDateTime(payment.reviewedAt) : "—"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
