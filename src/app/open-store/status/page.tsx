import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { title: string; body: string }> = {
  PENDING_PAYMENT: { title: "بانتظار الدفع", body: "اختار الخطة وحوّل المبلغ وارفع الإيصال لنراجعه." },
  PENDING_REVIEW: { title: "إيصالك تحت المراجعة", body: "استلمنا الإيصال. نراجع التحويل ونفعّل المتجر، وتقدر تتابع من هنا في أي وقت." },
  ACTIVE: { title: "متجرك مفعّل", body: "متجرك ظاهر للعملاء الآن. تقدر تضيف منتجاتك من لوحة المتجر." },
  SUSPENDED: { title: "المتجر موقوف", body: "تواصل مع إدارة تجاري لمعرفة السبب." },
  EXPIRED: { title: "الاشتراك منتهي", body: "جدّد الاشتراك ليرجع المتجر للظهور." },
};

export default async function StoreStatusPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, subscriptionExpiresAt: true },
  });
  if (!store) redirect("/open-store");

  const payments = await prisma.storePayment.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, planName: true, amount: true, status: true, createdAt: true, reviewNote: true },
  });

  const state = STATUS[store.status] ?? STATUS.PENDING_PAYMENT;

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>الخطوة ٣ من ٣</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>{state.title}</h1>
          <p style={{ color: "var(--ink-muted)" }}>{state.body}</p>
          {store.subscriptionExpiresAt ? (
            <p style={{ marginTop: "var(--s-2)" }}>ينتهي الاشتراك: {formatDateTime(store.subscriptionExpiresAt)}</p>
          ) : null}

          {store.status === "PENDING_PAYMENT" ? (
            <Link href="/open-store/payment" className="gx-btn gx-btn-primary" style={{ marginTop: "var(--s-4)", display: "inline-block" }}>
              إكمال الاشتراك
            </Link>
          ) : null}
          {store.status === "ACTIVE" ? (
            <p style={{ marginTop: "var(--s-4)", fontWeight: 700 }}>
              صفحة متجرك: <Link href={`/store/${store.slug}`} className="gx-link">/store/{store.slug}</Link>
            </p>
          ) : null}

          <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 800, marginTop: "var(--s-5)" }}>الدفعات</h2>
          {payments.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>لا توجد دفعات بعد.</p>
          ) : (
            <ul style={{ marginTop: "var(--s-2)", display: "grid", gap: "var(--s-2)" }}>
              {payments.map((payment) => (
                <li key={payment.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
                  <span>{payment.planName}</span>
                  <span>{formatMoney(payment.amount)}</span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{formatDateTime(payment.createdAt)}</span>
                  <span style={{ marginInlineStart: "auto", fontWeight: 700 }}>
                    {payment.status === "PENDING" ? "تحت المراجعة" : payment.status === "APPROVED" ? "مقبولة" : "مرفوضة"}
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
