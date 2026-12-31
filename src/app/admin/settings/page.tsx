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
import { formatDateTimeLatin, formatMoney, formatNumber } from "@/lib/pos-time.mjs";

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
    redirect(`/admin/settings?fee=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const raw = String(formData.get("deliveryFeeFlat") || "").trim();
  const value = raw === "" ? null : Math.trunc(Number(raw));
  if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100000)) {
    redirect(`/admin/settings?fee=${encodeURIComponent("Enter a whole amount in pounds, or leave it empty to keep it unset.")}`);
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
  redirect(`/admin/settings?fee=${encodeURIComponent(value === null ? "No default delivery price is set. Orders are unaffected: each store quotes its own." : `Delivery set to ${value} EGP.`)}`);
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
    redirect(`/admin/settings?transfer=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const label = String(formData.get("label") || "").trim();
  const number = String(formData.get("number") || "").replace(/[\s-]/g, "").trim();
  if (label.length < 3 || label.length > 60) {
    redirect(`/admin/settings?transfer=${encodeURIComponent("Enter the name of the method you accept, between 3 and 60 characters.")}`);
  }
  if (!/^01[0-9]{9}$/.test(number)) {
    redirect(`/admin/settings?transfer=${encodeURIComponent("The transfer number must be 11 digits starting with 01.")}`);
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
  redirect(`/admin/settings?transfer=${encodeURIComponent("Transfer details updated.")}`);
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
      : `/admin/settings?reset=${encodeURIComponent(result.problems.join(" · ") || "Could not create the export file.")}`,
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
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Platform settings" subtitle="The owner, the plans, the transfer number and the danger zone." />

      <Card>
        <CardHead title="Owner" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          {settings?.ownerEmail || "Not set yet"} — this account cannot be deleted, suspended or have its role changed from any screen.
        </p>
      </Card>

      <Card>
        <CardHead title="Default delivery price (no longer a gate)" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            Each store now quotes the delivery for its own order from the address, so nothing here blocks an order.
            {settings?.deliveryFeeFlat === null || settings?.deliveryFeeFlat === undefined
              ? " No default is set, which is fine: the store answers every order itself."
              : ` The default is ${formatMoney(settings.deliveryFeeFlat)}, kept as a reference for stores that ask.`}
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
              placeholder="For example 25"
              aria-label="Delivery price in pounds"
              style={{ flex: "0 1 160px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <Button type="submit">Save the delivery price</Button>
            <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
              Leave it empty for no default. Orders are not affected either way.
            </span>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="Transfer details" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            This is what the merchant sees on the subscription payment page: the name of the method you accept, and the number they transfer to.
          </p>
          {params.transfer ? <Alert tone={params.transfer.startsWith("Done") ? "ok" : "warn"}>{params.transfer}</Alert> : null}
          <form action={saveTransferDestination} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
            <input
              name="label"
              defaultValue={transfer?.label ?? "Etisalat Cash or any transfer method"}
              aria-label="Transfer method name"
              maxLength={60}
              style={{ flex: "1 1 240px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <input
              name="number"
              defaultValue={transfer?.number ?? "01144091951"}
              aria-label="Transfer number"
              dir="ltr"
              inputMode="numeric"
              maxLength={11}
              style={{ flex: "0 1 170px", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
            />
            <Button type="submit">Save the transfer details</Button>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="Subscription plans" />
        <ul style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          {plans.map((plan) => (
            <li key={plan.id}>{`${plan.name} · ${formatMoney(plan.price)} · ${plan.months} months`}</li>
          ))}
        </ul>
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)" }}>
          Transfer number: {destination ? <>{destination.label} — <span dir="ltr">{destination.number}</span></> : "Could not load the transfer details right now."}
        </p>
      </Card>

      <Card>
        <CardHead title="Sign out" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>
            Closes your session on this device and returns you to the homepage as a guest. Orders, stores and your settings stay as they are.
          </p>
          <form action="/api/auth/logout" method="POST" style={{ margin: 0 }}>
            <Button type="submit" variant="secondary">Sign out of the account</Button>
          </form>
        </div>
      </Card>

      <Card>
        <CardHead title="Danger zone" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          <Alert tone="warn">
            Delete every account except yours. This cannot be undone. Read the numbers before confirming.
          </Alert>
          {params.reset && params.reset !== "done" ? <Alert tone="error">{params.reset}</Alert> : null}
          {params.reset === "done" ? <Alert tone="ok">Deleted. The export file stays as it is and can be downloaded.</Alert> : null}
          {!preview.ok ? <Alert tone="warn">Could not count what would be deleted. Nothing was deleted; refresh in a moment before trying again.</Alert> : null}
          <ul style={{ margin: "var(--s-3) 0", display: "grid", gap: 6, opacity: preview.ok ? 1 : 0.4 }}>
            {Object.entries(preview.counts).map(([label, count]) => (
              <li key={label} style={{ display: "flex", justifyContent: "space-between", maxWidth: 420 }}>
                <span>{label}</span>
                <strong>{count}</strong>
              </li>
            ))}
            <li style={{ display: "flex", justifyContent: "space-between", maxWidth: 420, borderTop: "1px solid var(--border)", paddingTop: 6 }}>
              <span>Total</span>
              <strong>{preview.total}</strong>
            </li>
          </ul>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            What stays: your account and its sign-in keys, the platform settings, the plans, the transfer numbers, the POS catalogue (products, categories, suppliers and its settings), and the operations log.
          </p>
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "var(--s-3)", marginTop: "var(--s-3)" }}>
            <h3 style={{ margin: 0 }}>1. A file of what will be deleted</h3>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginTop: 6 }}>
              A data export, not a database backup. It saves the rows of every table this action deletes,
              and it does not save uploaded files (ID photos, receipts and delivery files), passwords or sign-in keys.
            </p>
            {latestExport ? (
              <p style={{ display: "grid", gap: 4 }}>
                <span>{`Last file: ${formatDateTimeLatin(latestExport.createdAt)} · ${formatNumber(latestExport.totalRows)} rows · ${formatNumber(Math.max(1, Math.round(latestExport.sizeBytes / 1024)))} KB`}</span>
                <a href={`/api/admin/exports/${latestExport.id}`} style={{ fontWeight: 700 }}>Download the file</a>
              </p>
            ) : (
              <p style={{ color: "var(--ink-muted)" }}>No file yet. Create one and keep it before any deletion.</p>
            )}
            <form action={createExport} style={{ marginTop: "var(--s-2)" }}>
              <Button type="submit" variant="secondary">Create the export file</Button>
            </form>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "var(--s-3)", marginTop: "var(--s-3)" }}>
            <h3 style={{ margin: 0 }}>2. Confirm and delete</h3>
            <form action={reset} style={{ display: "grid", gap: "var(--s-2)", maxWidth: 420, marginTop: "var(--s-2)" }}>
              <input type="hidden" name="exportId" value={latestExport?.id ?? ""} />
              <label style={{ fontSize: "var(--text-sm)" }}>
                Type {RESET_PHRASE} to confirm
                <input name="phrase" required disabled={!latestExport} className="gx-input" style={{ marginTop: 6 }} />
              </label>
              <Button type="submit" variant="secondary" disabled={!latestExport}>Delete every account</Button>
            </form>
            {!latestExport ? (
              <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                Deletion stays disabled until an export is ready. If the data changes after the export, deletion stops and asks for a new file.
              </p>
            ) : null}
          </div>
        </div>
      </Card>
    </Shell>
  );
}
