import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Card, CardHead, Chip, PageTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PENDING_REVIEW: "Awaiting review",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  EXPIRED: "Ended",
};

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const owner = await requireAdmin();
  const denied = (await searchParams).denied === "1";

  const [pendingPayments, storesByStatus, users, newUsers, orders] = await Promise.all([
    prisma.storePayment.count({ where: { status: "PENDING" } }),
    prisma.store.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
    prisma.order.count(),
  ]);

  const statusCount = (status: string) => storesByStatus.find((row) => row.status === status)?._count._all ?? 0;

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Admin console" subtitle="The platform as it stands right now, not an estimate." />

      {denied && (
        <div role="alert" style={{ marginBottom: "var(--s-3)", padding: "var(--s-3)", borderRadius: 12, border: "1px solid #f5c2c0", background: "#fdf3f2", color: "#8a1c14", fontWeight: 700 }}>
          You do not have access to that screen. Ask the platform owner for the permission if you need it.
        </div>
      )}

      <div className="gx-grid gx-grid-stats">
        <StatCard label="Subscriptions awaiting review" value={String(pendingPayments)} icon="wallet" note="Each one is a transfer receipt waiting for your decision" />
        <StatCard label="Active stores" value={String(statusCount("ACTIVE"))} icon="store" />
        <StatCard label="Stores awaiting payment" value={String(statusCount("PENDING_PAYMENT") + statusCount("PENDING_REVIEW"))} icon="receipt" />
        <StatCard label="Accounts" value={String(users)} icon="users" note={`${newUsers} in the last 7 days`} />
      </div>

      <Card>
        <CardHead title="Stores by status" />
        <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "var(--s-3)" }}>
          {["ACTIVE", "PENDING_REVIEW", "PENDING_PAYMENT", "SUSPENDED", "EXPIRED"].map((status) => (
            <Chip key={status} tone={status === "ACTIVE" ? "ok" : status === "PENDING_REVIEW" ? "warn" : "neutral"}>
              {STATUS_LABEL[status]} · {statusCount(status)}
            </Chip>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="What needs your decision" action={<Link className="gx-link" href="/admin/stores">Open the menu</Link>} />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          {pendingPayments > 0
            ? `${pendingPayments} transfer receipts await review. Approving opens the store and sets the subscription end date.`
            : "No receipt is waiting for review right now."}
        </p>
      </Card>

      <Card>
        <CardHead title="Orders on the platform" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          {orders > 0 ? `${orders} orders recorded.` : "No orders recorded yet."}
        </p>
      </Card>
    </Shell>
  );
}
