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
  ACTIVE: "نشط",
  SUSPENDED: "موقوف",
  EXPIRED: "منتهي",
};

export default async function AdminHome() {
  const owner = await requireAdmin();

  const [pendingPayments, storesByStatus, users, newUsers, orders] = await Promise.all([
    prisma.storePayment.count({ where: { status: "PENDING" } }),
    prisma.store.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
    prisma.order.count(),
  ]);

  const statusCount = (status: string) => storesByStatus.find((row) => row.status === status)?._count._all ?? 0;

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle title="لوحة الإدارة" subtitle="حالة المنصة كما هي الآن، لا تقديرات." />

      <div className="gx-grid gx-grid-stats">
        <StatCard label="اشتراكات بانتظار المراجعة" value={String(pendingPayments)} icon="wallet" note="كل واحد منها إيصال تحويل ينتظر قرارك" />
        <StatCard label="متاجر نشطة" value={String(statusCount("ACTIVE"))} icon="store" />
        <StatCard label="متاجر بانتظار الدفع" value={String(statusCount("PENDING_PAYMENT") + statusCount("PENDING_REVIEW"))} icon="receipt" />
        <StatCard label="حسابات" value={String(users)} icon="users" note={`${newUsers} خلال آخر ٧ أيام`} />
      </div>

      <Card>
        <CardHead title="المتاجر بحسب الحالة" />
        <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "var(--s-3)" }}>
          {["ACTIVE", "PENDING_REVIEW", "PENDING_PAYMENT", "SUSPENDED", "EXPIRED"].map((status) => (
            <Chip key={status} tone={status === "ACTIVE" ? "ok" : status === "PENDING_REVIEW" ? "warn" : "neutral"}>
              {STATUS_LABEL[status]} · {statusCount(status)}
            </Chip>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title="ما يحتاج قرارك" action={<Link className="gx-link" href="/admin/stores">فتح القائمة</Link>} />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          {pendingPayments > 0
            ? `${pendingPayments} إيصال تحويل بانتظار المراجعة. الموافقة تفتح المتجر وتحدد تاريخ انتهاء الاشتراك.`
            : "لا يوجد إيصال بانتظار المراجعة الآن."}
        </p>
      </Card>

      <Card>
        <CardHead title="الطلبات على المنصة" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          {orders > 0 ? `${orders} طلب مسجّل.` : "لا توجد طلبات مسجّلة بعد."}
        </p>
      </Card>
    </Shell>
  );
}
