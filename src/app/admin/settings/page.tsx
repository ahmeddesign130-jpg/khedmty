import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, PageTitle } from "@/components/ui/primitives";
import { resetPreview, runAccountReset, RESET_PHRASE } from "@/lib/account-reset";
import { saveAccountExport } from "@/lib/account-export";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { ensurePlans, transferDestination } from "@/lib/merchant-onboarding";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

async function reset(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ACCOUNTS_RESET"), { limit: 3, windowMs: 60 * 60 * 1000 }).allowed) return;
  const result = await runAccountReset({
    actorId: owner.id,
    phrase: String(formData.get("phrase") || ""),
    exportId: String(formData.get("exportId") || ""),
  });
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  redirect(result.ok ? "/admin/settings?reset=done" : `/admin/settings?reset=${encodeURIComponent(result.message)}`);
}

/**
 * The delivery fee. It is a platform setting, and it starts unset: checkout refuses
 * to complete an order until a real number is here, so nobody is promised free
 * delivery by accident.
 */
async function saveDeliveryFee(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "DELIVERY_FEE"), { limit: 10, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/settings?fee=${encodeURIComponent("محاولات كثيرة في وقت قصير.")}`);
  }

  const raw = String(formData.get("deliveryFeeFlat") || "").trim();
  const value = raw === "" ? null : Math.trunc(Number(raw));
  if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100000)) {
    redirect(`/admin/settings?fee=${encodeURIComponent("اكتب مبلغاً صحيحاً بالجنيه، أو اتركه فارغاً ليبقى غير محدد.")}`);
  }

  await prisma.platformSettings.upsert({
    where: { id: "main" },
    create: { id: "main", deliveryFeeFlat: value },
    update: { deliveryFeeFlat: value },
  });
  await recordAudit({
    actorId: owner.id,
    action: "PLATFORM_DELIVERY_FEE_SET",
    targetType: "PLATFORM",
    targetId: "main",
    details: { deliveryFeeFlat: value },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  redirect(`/admin/settings?fee=${encodeURIComponent(value === null ? "التوصيل الآن غير محدد، ولن يكتمل أي طلب حتى تحدده." : `تم ضبط التوصيل على ${value} ج.م.`)}`);
}

/**
 * Where merchants send the money. The label is the owner's words, not ours: it
 * names the methods he accepts, so it is data he edits rather than copy in code.
 */
async function saveTransferDestination(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "TRANSFER_DESTINATION"), { limit: 10, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/settings?transfer=${encodeURIComponent("محاولات كثيرة في وقت قصير.")}`);
  }

  const label = String(formData.get("label") || "").trim();
  const number = String(formData.get("number") || "").replace(/[\s-]/g, "").trim();
  if (label.length < 3 || label.length > 60) {
    redirect(`/admin/settings?transfer=${encodeURIComponent("اكتب اسم الطريقة اللي بتقبلها، بين ٣ و٦٠ حرفاً.")}`);
  }
  if (!/^01[0-9]{9}$/.test(number)) {
    redirect(`/admin/settings?transfer=${encodeURIComponent("رقم التحويل لازم يكون ١١ رقماً يبدأ بـ 01.")}`);
  }

  const current = await prisma.paymentDestination.findFirst({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  if (current) {
    await prisma.paymentDestination.update({ where: { id: current.id }, data: { label, number } });
  } else {
    await prisma.paymentDestination.create({ data: { label, number, isActive: true, sortOrder: 1 } });
  }
  await recordAudit({
    actorId: owner.id,
    action: "TRANSFER_DESTINATION_UPDATED",
    targetType: "PLATFORM",
    targetId: "payment-destination",
    details: { label, number },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/open-store/payment");
  redirect(`/admin/settings?transfer=${encodeURIComponent("تم تحديث بيانات التحويل.")}`);
}

async function createExport() {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ACCOUNTS_EXPORT"), { limit: 6, windowMs: 60 * 60 * 1000 }).allowed) return;
  const result = await saveAccountExport({ actorId: owner.id, keep: owner.id });
  revalidatePath("/admin/settings");
  redirect(
    result.ok
      ? `/admin/settings?exported=${result.export.id}`
      : `/admin/settings?reset=${encodeURIComponent(result.problems.join(" · ") || "تعذر إنشاء ملف التصدير.")}`,
  );
}

function settled<T>(result: PromiseSettledResult<T>, fallback: T, label: string): T {
  if (result.status === "fulfilled") return result.value;
  console.error("[admin-settings] read_failed", label, result.reason instanceof Error ? result.reason.message : String(result.reason));
  return fallback;
}

export default async function AdminSettings({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; exported?: string; fee?: string; transfer?: string }>;
}) {
  const owner = await requireOwner();
  const params = await searchParams;
  // One slow or failing read must not take the whole screen down with it: each
  // part falls back on its own and the screen says what it could not load.
  const [previewResult, plansResult, destinationResult, settingsResult, transferResult, exportResult] = await Promise.allSettled([
    resetPreview(),
    ensurePlans(),
    transferDestination(),
    prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true, paymentInstructions: true, deliveryFeeFlat: true } }),
    prisma.paymentDestination.findFirst({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { label: true, number: true } }),
    prisma.dataExport.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true, totalRows: true, sizeBytes: true } }),
  ]);
  const preview = settled(previewResult, { counts: {} as Record<string, number>, ownerEmail: null, total: 0, ok: false }, "preview");
  const plans = settled(plansResult, [], "plans");
  const destination = settled(destinationResult, null, "destination");
  const settings = settled(settingsResult, null, "settings");
  const transfer = settled(transferResult, null, "transfer");
  const latestExport = settled(exportResult, null, "export");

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
        <CardHead title="سعر التوصيل" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            {settings?.deliveryFeeFlat === null || settings?.deliveryFeeFlat === undefined
              ? "غير محدد الآن: لا يكتمل أي طلب في السوق حتى تضبط المبلغ، ولا تظهر كلمة «مجاناً» في أي شاشة."
              : `المبلغ الحالي ${formatMoney(settings.deliveryFeeFlat)} على كل طلب.`}
          </p>
          {params.fee ? <Alert tone={settings?.deliveryFeeFlat === null || settings?.deliveryFeeFlat === undefined ? "warn" : "ok"}>{params.fee}</Alert> : null}
          <form action={saveDeliveryFee} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
            <input
              name="deliveryFeeFlat"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              defaultValue={settings?.deliveryFeeFlat ?? ""}
              placeholder="مثلاً 25"
              aria-label="سعر التوصيل بالجنيه"
              style={{ flex: "0 1 160px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <Button type="submit">حفظ سعر التوصيل</Button>
            <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
              اتركه فارغاً لإلغاء التحديد ووقف إتمام الطلبات.
            </span>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="بيانات التحويل" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            دي اللي بتظهر للتاجر في صفحة دفع الاشتراك: اسم الطريقة اللي بتقبلها، والرقم اللي بيحوّل عليه.
          </p>
          {params.transfer ? <Alert tone={params.transfer.startsWith("تم") ? "ok" : "warn"}>{params.transfer}</Alert> : null}
          <form action={saveTransferDestination} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
            <input
              name="label"
              defaultValue={transfer?.label ?? "اتصالات كاش أو أي طريقة تحويل"}
              aria-label="اسم طريقة التحويل"
              maxLength={60}
              style={{ flex: "1 1 240px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <input
              name="number"
              defaultValue={transfer?.number ?? "01144091951"}
              aria-label="رقم التحويل"
              dir="ltr"
              inputMode="numeric"
              maxLength={11}
              style={{ flex: "0 1 170px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <Button type="submit">حفظ بيانات التحويل</Button>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="خطط الاشتراك" />
        <ul style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          {plans.map((plan) => (
            <li key={plan.id}>{plan.name} · {formatMoney(plan.price)} · {plan.months} شهر</li>
          ))}
        </ul>
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          رقم التحويل: {destination ? <>{destination.label} — <span dir="ltr">{destination.number}</span></> : "تعذر تحميل بيانات التحويل الآن."}
        </p>
      </Card>

      <Card>
        <CardHead title="تسجيل الخروج" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>
            يقفل جلستك على هذا الجهاز ويرجعك للصفحة الرئيسية كزائر. الطلبات والمتاجر وإعداداتك تفضل زي ما هي.
          </p>
          <form action="/api/auth/logout" method="POST" style={{ margin: 0 }}>
            <Button type="submit" variant="secondary">تسجيل الخروج من الحساب</Button>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="منطقة الخطر" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          <Alert tone="warn">
            حذف كل الحسابات ما عدا حسابك. لا يمكن التراجع. اقرأ الأرقام قبل التأكيد.
          </Alert>
          {params.reset && params.reset !== "done" ? <Alert tone="error">{params.reset}</Alert> : null}
          {params.reset === "done" ? <Alert tone="ok">تم الحذف. ملف التصدير باقٍ كما هو ويمكن تنزيله.</Alert> : null}
          {!preview.ok ? <Alert tone="warn">تعذر حساب أرقام الحذف الآن. لم يُحذف شيء — حدّث الصفحة بعد لحظة قبل أي محاولة حذف.</Alert> : null}
          <ul style={{ margin: "var(--s-3) 0", display: "grid", gap: 6, opacity: preview.ok ? 1 : 0.4 }}>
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
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "var(--s-3)", marginTop: "var(--s-3)" }}>
            <h3 style={{ margin: 0 }}>١. ملف بما سيُحذف</h3>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginTop: 6 }}>
              ملف تصدير بيانات، وليس نسخة احتياطية لقاعدة البيانات. يحفظ صفوف كل الجداول التي يحذفها هذا الإجراء،
              ولا يحفظ الملفات المرفوعة (صور البطاقات والإيصالات وملفات التسليم)، ولا كلمات المرور، ولا مفاتيح الدخول.
            </p>
            {latestExport ? (
              <p style={{ display: "grid", gap: 4 }}>
                <span>آخر ملف: {formatDateTime(latestExport.createdAt)} · {formatNumber(latestExport.totalRows)} صف · {formatNumber(Math.max(1, Math.round(latestExport.sizeBytes / 1024)))} ك.ب</span>
                <a href={`/api/admin/exports/${latestExport.id}`} style={{ fontWeight: 700 }}>تنزيل الملف</a>
              </p>
            ) : (
              <p style={{ color: "var(--ink-muted)" }}>لا يوجد ملف بعد. أنشئ ملفًا ثم احفظه عندك قبل أي حذف.</p>
            )}
            <form action={createExport} style={{ marginTop: "var(--s-2)" }}>
              <Button type="submit" variant="secondary">إنشاء ملف التصدير</Button>
            </form>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "var(--s-3)", marginTop: "var(--s-3)" }}>
            <h3 style={{ margin: 0 }}>٢. التأكيد والحذف</h3>
            <form action={reset} style={{ display: "grid", gap: "var(--s-2)", maxWidth: 420, marginTop: "var(--s-2)" }}>
              <input type="hidden" name="exportId" value={latestExport?.id ?? ""} />
              <label style={{ fontSize: "var(--text-sm)" }}>
                اكتب «{RESET_PHRASE}» للتأكيد
                <input name="phrase" required disabled={!latestExport} className="gx-input" style={{ marginTop: 6 }} />
              </label>
              <Button type="submit" variant="secondary" disabled={!latestExport}>حذف كل الحسابات</Button>
            </form>
            {!latestExport ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                الحذف معطّل حتى يوجد ملف تصدير جاهز. ولو تغيّرت البيانات بعد التصدير يتوقف الحذف ويطلب ملفًا جديدًا.
              </p>
            ) : null}
          </div>
        </div>
      </Card>
    </Shell>
  );
}
