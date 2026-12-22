import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, PageTitle } from "@/components/ui/primitives";
import { resetPreview, runAccountReset, RESET_PHRASE } from "@/lib/account-reset";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { ensurePlans, transferDestination } from "@/lib/merchant-onboarding";
import { formatMoney } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

async function reset(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ACCOUNTS_RESET"), { limit: 3, windowMs: 60 * 60 * 1000 }).allowed) return;
  await runAccountReset({ actorId: owner.id, phrase: String(formData.get("phrase") || "") });
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
}

export default async function AdminSettings() {
  const owner = await requireOwner();
  const [preview, plans, destination, settings] = await Promise.all([
    resetPreview(),
    ensurePlans(),
    transferDestination(),
    prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true, paymentInstructions: true } }),
  ]);

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle title="إعدادات المنصة" subtitle="المالك، والخطط، ورقم التحويل، ومنطقة الخطر." />

      <Card>
        <CardHead title="المالك" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          {settings?.ownerEmail || "لم يُحدَّد بعد"} — هذا الحساب لا يمكن حذفه أو تعطيله أو تغيير دوره من أي شاشة.
        </p>
      </Card>

      <Card>
        <CardHead title="خطط الاشتراك" />
        <ul style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          {plans.map((plan) => (
            <li key={plan.id}>{plan.name} · {formatMoney(plan.price)} · {plan.months} شهر</li>
          ))}
        </ul>
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          رقم التحويل: {destination.label} — <span dir="ltr">{destination.number}</span>
        </p>
      </Card>

      <Card>
        <CardHead title="منطقة الخطر" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          <Alert tone="warn">
            حذف كل الحسابات ما عدا حسابك. لا يمكن التراجع. اقرأ الأرقام قبل التأكيد.
          </Alert>
          <ul style={{ margin: "var(--s-3) 0", display: "grid", gap: 6 }}>
            {Object.entries(preview.counts).map(([label, count]) => (
              <li key={label} style={{ display: "flex", justifyContent: "space-between", maxWidth: 420 }}>
                <span>{label}</span>
                <strong>{count}</strong>
              </li>
            ))}
            <li style={{ display: "flex", justifyContent: "space-between", maxWidth: 420, borderTop: "1px solid var(--border)", paddingTop: 6 }}>
              <span>الإجمالي</span>
              <strong>{preview.total}</strong>
            </li>
          </ul>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            يبقى: حسابك ومفاتيح الدخول الخاصة به، إعدادات المنصة، الخطط، أرقام التحويل، كتالوج نقاط البيع (المنتجات والتصنيفات والموردين وإعداداته)، وسجل العمليات.
          </p>
          <form action={reset} style={{ display: "grid", gap: "var(--s-2)", maxWidth: 420, marginTop: "var(--s-3)" }}>
            <label style={{ fontSize: "var(--text-sm)" }}>
              اكتب «{RESET_PHRASE}» للتأكيد
              <input name="phrase" required className="gx-input" style={{ marginTop: 6 }} />
            </label>
            <Button type="submit" variant="secondary">حذف كل الحسابات</Button>
          </form>
        </div>
      </Card>
    </Shell>
  );
}
