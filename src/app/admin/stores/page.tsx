import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { reviewStorePayment } from "@/lib/store-review";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "بانتظار الدفع",
  PENDING_REVIEW: "بانتظار المراجعة",
  ACTIVE: "نشط",
  SUSPENDED: "موقوف",
  EXPIRED: "منتهي",
};

async function review(formData: FormData) {
  "use server";
  const owner = await requireAdmin("STORES");

  // The mutation must come from this site, and one owner cannot fire an
  // unlimited number of settlements in a window.
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  const budget = rateLimit(mutationBudgetKey(owner.id, "STORE_PAYMENT"), { limit: 40, windowMs: 10 * 60 * 1000 });
  if (!budget.allowed) return;

  const paymentId = String(formData.get("paymentId") || "");
  const action = String(formData.get("action") || "") === "REJECT" ? "REJECT" : "APPROVE";
  const reason = String(formData.get("reason") || "");
  if (!paymentId) return;
  await reviewStorePayment({ paymentId, action, reason, actorId: owner.id });
  revalidatePath("/admin/stores");
  revalidatePath("/admin");
}

export default async function AdminStores({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const owner = await requireAdmin("STORES");
  const params = await searchParams;

  const [payments, stores] = await Promise.all([
    prisma.storePayment.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { store: { select: { id: true, name: true, slug: true, status: true, idFrontPath: true, idBackPath: true } } },
    }),
    prisma.store.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        createdAt: true,
        subscriptionExpiresAt: true,
        idFrontPath: true,
        idBackPath: true,
        owner: { select: { email: true, displayName: true } },
      },
    }),
  ]);

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle title="المتاجر والاشتراكات" subtitle="كل إيصال تحويل ينتظر قرارك، والموافقة هي ما يفتح المتجر." />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">تم تسجيل القرار.</Alert> : null}

      <Card>
        <CardHead title={`بانتظار المراجعة (${payments.length})`} />
        {payments.length === 0 ? (
          <EmptyState icon="check" title="لا شيء بانتظار المراجعة" body="كل الإيصالات تمت مراجعتها." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {payments.map((payment) => (
              <div key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap" }}>
                  <div>
                    <strong>{payment.store.name}</strong>
                    <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{payment.store.slug}</div>
                  </div>
                  <div>{payment.planName} · {formatMoney(payment.amount)}</div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(payment.createdAt)}</div>
                  <span style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                    <a className="gx-link" href={`/api/admin/receipts/store/${payment.id}`} target="_blank" rel="noreferrer">الإيصال</a>
                    {payment.store.idFrontPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/front`} target="_blank" rel="noreferrer">البطاقة: الوش</a>
                    ) : null}
                    {payment.store.idBackPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/back`} target="_blank" rel="noreferrer">البطاقة: الضهر</a>
                    ) : null}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <form action={review}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="action" value="APPROVE" />
                    <Button type="submit">موافقة وتفعيل</Button>
                  </form>
                  <form action={review} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center", flex: "1 1 320px" }}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="action" value="REJECT" />
                    <input
                      name="reason"
                      placeholder="سبب الرفض (مطلوب)"
                      style={{ flex: "1 1 180px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
                    />
                    <Button type="submit" variant="secondary">رفض</Button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="المتاجر" />
        {stores.length === 0 ? (
          <EmptyState icon="store" title="لا توجد متاجر بعد" body="أول متجر يظهر هنا بعد إنشاء حسابه." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {stores.map((store) => (
              <div key={store.id} style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{store.name}</strong>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{store.owner.email}</span>
                <Chip tone={store.status === "ACTIVE" ? "ok" : store.status === "PENDING_REVIEW" ? "warn" : "neutral"}>
                  {STATUS_LABEL[store.status] ?? store.status}
                </Chip>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  {store.subscriptionExpiresAt ? formatDateTime(store.subscriptionExpiresAt) : "—"}
                </span>
                <span style={{ fontSize: "var(--text-xs)" }}>
                  {store.idFrontPath && store.idBackPath ? "البطاقة مرفوعة" : "البطاقة ناقصة"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
