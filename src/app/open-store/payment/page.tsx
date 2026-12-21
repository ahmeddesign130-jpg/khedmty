import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensurePlans, transferDestination } from "@/lib/merchant-onboarding";
import PaymentStep from "./PaymentStep";

export const dynamic = "force-dynamic";

export default async function StorePaymentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, status: true },
  });
  if (!store) redirect("/open-store");
  if (store.status === "ACTIVE") redirect("/open-store/status");

  const [plans, destination, pending] = await Promise.all([
    ensurePlans(),
    transferDestination(),
    prisma.storePayment.findFirst({ where: { storeId: store.id, status: "PENDING" }, select: { id: true, amount: true, planName: true, createdAt: true } }),
  ]);

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>الخطوة ٢ من ٣</p>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>اشتراك {store.name}</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            الدفع بتحويل يدوي. متجرك يظهر للعملاء بعد مراجعة الإيصال، مش بمجرد التحويل.
          </p>

          {pending ? (
            <div className="gx-alert gx-alert-ok" style={{ marginBottom: "var(--s-3)" }}>
              عندك إيصال بانتظار المراجعة ({pending.planName} · {pending.amount} ج.م). هنراجعه ونبلغك.
              <Link href="/open-store/status" className="gx-link" style={{ marginInlineStart: 8 }}>متابعة الحالة</Link>
            </div>
          ) : (
            <PaymentStep plans={plans} destination={destination} />
          )}
        </div>
      </div>
    </main>
  );
}
