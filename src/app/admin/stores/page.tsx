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
import { formatDateTimeLatin, formatMoney, formatNumber } from "@/lib/pos-time.mjs";
import { AdminTable, type AdminColumn, type AdminRow } from "@/components/ui/admin-kit";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PENDING_REVIEW: "Awaiting review",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  EXPIRED: "Ended",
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
    redirect(`/admin/stores?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const storeId = String(formData.get("storeId") || "");
  const action = String(formData.get("action") || "");
  const reason = String(formData.get("reason") || "");
  if (!storeId) redirect(`/admin/stores?error=${encodeURIComponent("No store was given.")}`);

  const result =
    action === "REACTIVATE"
      ? await reactivateStore({ storeId, actorId: owner.id })
      : await suspendStore({ storeId, reason, actorId: owner.id });

  revalidatePath("/admin/stores");
  revalidatePath("/admin");
  redirect(`/admin/stores?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.ok ? "The store status change was recorded." : result.error)}`);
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
    redirect(`/admin/stores?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }
  const storeId = String(formData.get("storeId") || "");
  const next = String(formData.get("isTest") || "") === "true";
  const before = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, name: true, isTest: true } });
  if (!before) redirect(`/admin/stores?error=${encodeURIComponent("That store does not exist.")}`);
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
  redirect(`/admin/stores?ok=${encodeURIComponent(next ? "The store is marked as a test store; its numbers are left out." : "The store is no longer marked as a test store.")}`);
}

/**
 * An admin has looked at the national ID photos and vouches for them.
 *
 * This is the only thing that puts the verified badge in front of customers, and
 * it refuses when the photos were never uploaded: a badge with nothing behind it
 * is a promise the platform cannot keep.
 */
async function verifyStoreIdentity(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "STORE_ID_VERIFY"), { limit: 40, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/stores?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }
  const storeId = String(formData.get("storeId") || "");
  const next = String(formData.get("verified") || "") === "true";
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, name: true, idFrontPath: true, idBackPath: true, idVerifiedAt: true },
  });
  if (!store) redirect(`/admin/stores?error=${encodeURIComponent("That store does not exist.")}`);
  if (next && !(store.idFrontPath && store.idBackPath)) {
    redirect(`/admin/stores?error=${encodeURIComponent("This store has not uploaded both sides of the national ID, so there is nothing to verify.")}`);
  }
  await prisma.store.update({
    where: { id: store.id },
    data: next ? { idVerifiedAt: new Date(), idVerifiedById: owner.id } : { idVerifiedAt: null, idVerifiedById: null },
  });
  await recordAudit({
    actorId: owner.id,
    action: next ? "STORE_ID_VERIFIED" : "STORE_ID_UNVERIFIED",
    targetType: "STORE",
    targetId: store.id,
    details: { name: store.name, from: store.idVerifiedAt, to: next },
  });
  revalidatePath("/admin/stores");
  revalidatePath("/search");
  redirect(`/admin/stores?ok=${encodeURIComponent(next ? "The store is verified and the badge shows to customers." : "The verified badge was removed from the store.")}`);
}

export default async function AdminStores({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; open?: string }>;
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
        idVerifiedAt: true,
        owner: { select: { email: true, displayName: true } },
      },
    }),
  ]);

  const storeColumns: AdminColumn[] = [
    { key: "name", label: "Store", primary: true },
    { key: "owner", label: "Owner" },
    { key: "status", label: "Status" },
    { key: "identity", label: "Identity" },
    { key: "ends", label: "Subscription ends" },
    { key: "open", label: "Manage" },
  ];
  const storeRows: AdminRow[] = stores.map((store) => ({
    id: store.id,
    href: `/admin/stores?open=${store.id}`,
    cells: {
      name: store.isTest ? `${store.name} (test)` : store.name,
      owner: store.owner?.displayName || store.owner?.email || "—",
      status: STATUS_LABEL[store.status] ?? store.status,
      identity: store.idVerifiedAt ? "Verified" : store.idFrontPath ? "Waiting" : "Not uploaded",
      ends: store.subscriptionExpiresAt ? formatDateTimeLatin(store.subscriptionExpiresAt) : "—",
      open: "Open",
    },
    sort: {
      name: store.name,
      owner: store.owner?.email ?? "",
      status: store.status,
      identity: store.idVerifiedAt ? "verified" : store.idFrontPath ? "waiting" : "missing",
      ends: store.subscriptionExpiresAt?.getTime() ?? 0,
    },
    search: [store.name, store.owner?.displayName, store.owner?.email, store.slug].filter(Boolean).join(" "),
  }));

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Stores and subscriptions" subtitle="Every transfer receipt waits for your decision, and approval is what opens the store." />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">The decision was recorded.</Alert> : null}

      <div className="gx-strip">
        <div className="gx-strip-item">
          <span className="gx-strip-label">Stores</span>
          <span className="gx-strip-value">{formatNumber(stores.length)}</span>
          <span className="gx-strip-delta">{`${formatNumber(stores.filter((store) => store.status === "ACTIVE").length)} active`}</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Awaiting review</span>
          <span className="gx-strip-value">{formatNumber(payments.length)}</span>
          <span className="gx-strip-delta">Transfer receipts</span>
        </div>
        <div className="gx-strip-item">
          <span className="gx-strip-label">Identities waiting</span>
          <span className="gx-strip-value">{formatNumber(stores.filter((store) => store.idFrontPath && !store.idVerifiedAt).length)}</span>
          <span className="gx-strip-delta">ID uploaded, not checked</span>
        </div>
      </div>

      <h2 className="gx-section-title">All stores</h2>
      <AdminTable
        columns={storeColumns}
        rows={storeRows}
        pageSize={10}
        searchPlaceholder="Store or owner"
        empty="No store has registered yet."
        filters={[
          { key: "status", label: "All statuses", options: Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })) },
          { key: "identity", label: "Any identity", options: [{ value: "waiting", label: "Waiting to be checked" }, { value: "verified", label: "Verified" }, { value: "missing", label: "Not uploaded" }] },
        ]}
      />

      <Card>
        <CardHead title={`Awaiting review (${payments.length})`} />
        {payments.length === 0 ? (
          <EmptyState icon="check" title="Nothing awaiting review" body="Every receipt has been reviewed." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {payments.map((payment) => (
              <div key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap" }}>
                  <div>
                    <strong>{payment.store?.name ?? payment.user?.displayName ?? "New subscription request"}</strong>
                    <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }} dir="ltr">
                      {payment.store?.slug ?? payment.user?.email ?? ""}
                    </div>
                    {!payment.store ? (
                      <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                        There is no store yet: approval opens the store details step for them.
                      </div>
                    ) : null}
                  </div>
                  <div>{payment.planName} · {formatMoney(payment.amount)}</div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTimeLatin(payment.createdAt)}</div>
                  <span style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                    <a className="gx-link" href={`/api/admin/receipts/store/${payment.id}`} target="_blank" rel="noreferrer">Receipt</a>
                    {payment.store?.idFrontPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/front`} target="_blank" rel="noreferrer">ID card: front</a>
                    ) : null}
                    {payment.store?.idBackPath ? (
                      <a className="gx-link" href={`/admin/stores/${payment.store.id}/identity/back`} target="_blank" rel="noreferrer">ID card: back</a>
                    ) : null}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <form action={review}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="action" value="APPROVE" />
                    <Button type="submit">{payment.store ? "Approve and activate" : "Approve the transfer"}</Button>
                  </form>
                  <form action={review} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center", flex: "1 1 320px" }}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="action" value="REJECT" />
                    <input
                      name="reason"
                      placeholder="Reason for rejection (required)"
                      style={{ flex: "1 1 180px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
                    />
                    <Button type="submit" variant="secondary">Reject</Button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {params.open ? (
      <Card>
        <CardHead title="Store actions" />
        {stores.length === 0 ? (
          <EmptyState icon="store" title="No stores yet" body="The first store appears here once its account exists." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {stores.filter((store) => store.id === params.open).map((store) => (
              <div key={store.id} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-2) 0", borderBottom: "1px solid var(--line-soft)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{store.name}</strong>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{store.owner.email}</span>
                  <Chip tone={store.status === "ACTIVE" ? "ok" : store.status === "SUSPENDED" ? "danger" : store.status === "PENDING_REVIEW" ? "warn" : "neutral"}>
                    {STATUS_LABEL[store.status] ?? store.status}
                  </Chip>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    {store.subscriptionExpiresAt ? `Subscription ends ${formatDateTimeLatin(store.subscriptionExpiresAt)}` : "No subscription yet"}
                  </span>
                  <span style={{ fontSize: "var(--text-xs)" }}>
                    {store.idFrontPath && store.idBackPath ? "ID uploaded" : "ID missing"}
                  </span>
                  {store.idVerifiedAt ? <Chip tone="ok">ID verified</Chip> : null}
                  {store.isTest ? <Chip tone="info">Test store</Chip> : null}
                </div>

                <form action={verifyStoreIdentity} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                  <input type="hidden" name="storeId" value={store.id} />
                  <input type="hidden" name="verified" value={store.idVerifiedAt ? "false" : "true"} />
                  <Button type="submit" variant="secondary">
                    {store.idVerifiedAt ? "Remove the verified badge" : "I checked the ID: verify this store"}
                  </Button>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    {store.idVerifiedAt
                      ? `Checked ${formatDateTimeLatin(store.idVerifiedAt)}. The badge shows on the store page and in search.`
                      : "Open both sides of the ID above first. Verifying shows a badge to customers; nothing else changes."}
                  </span>
                </form>

                <form action={toggleTestStore} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center" }}>
                  <input type="hidden" name="storeId" value={store.id} />
                  <input type="hidden" name="isTest" value={store.isTest ? "false" : "true"} />
                  <span style={{ display: "flex", flex: "1 1 100%", width: "100%" }}>
                    <Button type="submit" variant="secondary" className="gx-btn-block">
                      {store.isTest ? "Remove the test mark" : "Mark as a test store"}
                    </Button>
                  </span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                    A test store stays as it is, but its orders and sales stay out of the platform numbers.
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
                      placeholder="Reason for suspension (required, shown to the merchant)"
                      aria-label={`Reason for suspending ${store.name}`}
                      style={{ flex: "1 1 240px", padding: "8px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
                    />
                    <Button type="submit" variant="secondary">Suspend the store</Button>
                  </form>
                ) : null}

                {store.status === "SUSPENDED" ? (
                  <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      Suspended: {store.suspendedReason || "No reason recorded"}
                    </span>
                    <form action={changeStoreState}>
                      <input type="hidden" name="storeId" value={store.id} />
                      <input type="hidden" name="action" value="REACTIVATE" />
                      <Button type="submit">Reactivate</Button>
                    </form>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
      ) : null}
    </Shell>
  );
}
