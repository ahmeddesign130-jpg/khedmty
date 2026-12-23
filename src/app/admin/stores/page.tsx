import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireOwner } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { reviewStorePayment } from "@/lib/store-review";
import { reactivateStore, suspendStore } from "@/lib/store-lifecycle";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PENDING_REVIEW: "Awaiting review",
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

/**
 * Suspend a live store, or put it back. Owner-only: an administrator who runs the
 * operating screens is not the person who decides a merchant goes dark.
 */
async function changeStoreState(formData: FormData) {
  "use server";
  const owner = await requireOwner();

  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "STORE_STATE"), { limit: 30, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/stores?error=${encodeURIComponent("محاولات كثيرة في وقت قصير.")}`);
  }

  const storeId = String(formData.get("storeId") || "");
  const action = String(formData.get("action") || "");
  const reason = String(formData.get("reason") || "");
  if (!storeId) redirect(`/admin/stores?error=${encodeURIComponent("لم يُحدَّد المتجر.")}`);

  const result =
    action === "REACTIVATE"
      ? await reactivateStore({ storeId, actorId: owner.id })
      : await suspendStore({ storeId, reason, actorId: owner.id });

  revalidatePath("/admin/stores");
  revalidatePath("/admin");
  redirect(`/admin/stores?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.ok ? "تم تسجيل تغيير حالة المتجر." : result.error)}`);
}

/**
 * Mark a store as the platform's own test store, or unmark it. A test store keeps
 * everything it has; its orders simply stop counting in the owner's numbers.
 */
async function toggleTestStore(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "STORE_TEST_FLAG"), { limit: 20, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/stores?error=${encodeURIComponent("محاولات كثيرة في وقت قصير.")}`);
  }
  const storeId = String(formData.get("storeId") || "");
  const next = String(formData.get("isTest") || "") === "true";
  const before = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, name: true, isTest: true } });
  if (!before) redirect(`/admin/stores?error=${encodeURIComponent("المتجر غير موجود.")}`);
  await prisma.store.update({ where: { id: before.id }, data: { isTest: next } });
  await recordAudit({
    actorId: owner.id,
    action: "STORE_TEST_FLAG_CHANGED",
    targetType: "STORE",
    targetId: before.id,
    details: { name: before.name, from: before.isTest, to: next },
  });
  revalidatePath("/admin/stores");
  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  redirect(`/admin/stores?ok=${encodeURIComponent(next ? "تم تعليم المتجر كمتجر اختبار، وأرقامه لن تُحسب." : "تم إلغاء تعليم المتجر كمتجر اختبار.")}`);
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
      include: {
        store: { select: { id: true, name: true, slug: true, status: true, idFrontPath: true, idBackPath: true } },
        user: { select: { email: true, displayName: true } },
      },
    }),
    prisma.store.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        suspendedReason: true,
        isTest: true,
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
                    <strong>{payment.store?.name ?? payment.user?.displayName ?? "طلب اشتراك جديد"}</strong>
                    <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }} dir="ltr">
                      {payment.store?.slug ?? payment.user?.email ?? ""}
                    </div>
                    {!payment.store ? (
                      <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                        لسه مفيش متجر: الموافقة بتفتحله خطوة بيانات المتجر.
                      </div>
                    ) : null}
                  </div>
                  <div>{payment.planName} · {formatMoney(payment.amount)}</div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(payment.createdAt)}</div>
                  <span style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                    <a className="gx-link" href={`/api/admin/receipts/store/${payment.id}`} target="_blank" rel="noreferrer">Receipt</a>
                    {payment.store?.idFrontPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/front`} target="_blank" rel="noreferrer">البطاقة: الوش</a>
                    ) : null}
                    {payment.store?.idBackPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/back`} target="_blank" rel="noreferrer">البطاقة: الضهر</a>
                    ) : null}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <form action={review}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="action" value="APPROVE" />
                    <Button type="submit">{payment.store ? "موافقة وتفعيل" : "موافقة على التحويل"}</Button>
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
              <div key={store.id} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-2) 0", borderBottom: "1px solid var(--line-soft)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{store.name}</strong>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{store.owner.email}</span>
                  <Chip tone={store.status === "ACTIVE" ? "ok" : store.status === "SUSPENDED" ? "danger" : store.status === "PENDING_REVIEW" ? "warn" : "neutral"}>
                    {STATUS_LABEL[store.status] ?? store.status}
                  </Chip>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    {store.subscriptionExpiresAt ? formatDateTime(store.subscriptionExpiresAt) : "—"}
                  </span>
                  <span style={{ fontSize: "var(--text-xs)" }}>
                    {store.idFrontPath && store.idBackPath ? "البطاقة مرفوعة" : "البطاقة ناقصة"}
                  </span>
                  {store.isTest ? <Chip tone="info">متجر اختبار</Chip> : null}
                </div>

                <form action={toggleTestStore} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center" }}>
                  <input type="hidden" name="storeId" value={store.id} />
                  <input type="hidden" name="isTest" value={store.isTest ? "false" : "true"} />
                  <Button type="submit" variant="secondary">
                    {store.isTest ? "إلغاء تعليم الاختبار" : "تعليم كمتجر اختبار"}
                  </Button>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    متجر الاختبار يبقى كما هو، لكن طلباته ومبيعاته لا تدخل في أرقام المنصة.
                  </span>
                </form>

                {store.status === "ACTIVE" ? (
                  <form action={changeStoreState} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                    <input type="hidden" name="storeId" value={store.id} />
                    <input type="hidden" name="action" value="SUSPEND" />
                    <input
                      name="reason"
                      required
                      minLength={3}
                      placeholder="سبب الإيقاف (مطلوب، يظهر للتاجر)"
                      aria-label={`سبب إيقاف ${store.name}`}
                      style={{ flex: "1 1 240px", padding: "8px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
                    />
                    <Button type="submit" variant="secondary">إيقاف المتجر</Button>
                  </form>
                ) : null}

                {store.status === "SUSPENDED" ? (
                  <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      موقوف: {store.suspendedReason || "بدون سبب مسجّل"}
                    </span>
                    <form action={changeStoreState}>
                      <input type="hidden" name="storeId" value={store.id} />
                      <input type="hidden" name="action" value="REACTIVATE" />
                      <Button type="submit">إعادة التفعيل</Button>
                    </form>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
