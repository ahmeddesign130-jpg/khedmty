import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireOwner } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { mutationBudgetKey } from "@/lib/request-guard.mjs";
import { recordAudit } from "@/lib/audit";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin } from "@/lib/pos-time.mjs";
import { sameOrigin } from "@/lib/request-guard.mjs";

export const dynamic = "force-dynamic";

async function decide(formData: FormData) {
  "use server";
  const owner = await requireAdmin("COMPLAINTS");
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;

  const id = String(formData.get("id") || "");
  const decision = String(formData.get("decision") || "");
  const note = String(formData.get("note") || "").trim();
  const releaseFront = formData.get("releaseFront") === "on";
  const releaseBack = formData.get("releaseBack") === "on";
  const confirm = String(formData.get("confirm") || "").trim();

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: { id: true, storeId: true, complainantId: true, status: true, store: { select: { idFrontPath: true, idBackPath: true, name: true } } },
  });
  if (!complaint) return;

  const releasing = releaseFront || releaseBack;
  if (releasing && confirm !== "I approve showing the ID card") return;

  await prisma.complaint.update({
    where: { id },
    data: {
      status: decision === "UPHELD" ? "UPHELD" : "DISMISSED",
      decidedById: owner.id,
      decidedAt: new Date(),
      decisionNote: note || null,
      releasedFront: releasing && releaseFront && Boolean(complaint.store.idFrontPath),
      releasedBack: releasing && releaseBack && Boolean(complaint.store.idBackPath),
      releasedAt: releasing ? new Date() : null,
      releasedById: releasing ? owner.id : null,
      merchantNotifiedAt: new Date(),
    },
  });

  await recordAudit({
    actorId: owner.id,
    action: releasing ? "COMPLAINT_UPHELD_WITH_ID_RELEASE" : `COMPLAINT_${decision === "UPHELD" ? "UPHELD" : "DISMISSED"}`,
    targetType: "COMPLAINT",
    targetId: complaint.id,
    details: {
      store: complaint.store.name,
      released: { front: releaseFront, back: releaseBack },
      files: [releaseFront ? complaint.store.idFrontPath : null, releaseBack ? complaint.store.idBackPath : null].filter(Boolean),
      note: note || null,
    },
  });

  revalidatePath(`/admin/complaints/${id}`);
  revalidatePath("/admin/complaints");
}

/**
 * Ban the store owner because of this complaint.
 *
 * Only from an upheld complaint, only by the platform owner, and never a
 * deletion: the account keeps its ID photos and this complaint stays attached to
 * the ban, because that evidence is the reason the ban exists. The store leaves
 * the public site immediately. Reversible with a recorded reason.
 */
async function banStoreOwner(formData: FormData) {
  "use server";
  const owner = await requireOwner();
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ACCOUNT_BAN"), { limit: 20, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/complaints?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const complaintId = String(formData.get("complaintId") || "");
  const reason = String(formData.get("reason") || "").trim();
  const lift = String(formData.get("lift") || "") === "true";

  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, status: true, store: { select: { id: true, ownerId: true, name: true } } },
  });
  if (!complaint) redirect(`/admin/complaints?error=${encodeURIComponent("That complaint does not exist.")}`);

  if (lift) {
    await prisma.user.update({
      where: { id: complaint.store.ownerId },
      data: { bannedAt: null, banReason: null, bannedById: null, banComplaintId: null },
    });
    await recordAudit({
      actorId: owner.id,
      action: "ACCOUNT_BAN_LIFTED",
      targetType: "USER",
      targetId: complaint.store.ownerId,
      details: { store: complaint.store.name, complaintId, reason },
    });
    revalidatePath(`/admin/complaints/${complaintId}`);
    redirect(`/admin/complaints/${complaintId}?ok=${encodeURIComponent("The ban was lifted and the reason recorded.")}`);
  }

  if (complaint.status !== "UPHELD") {
    redirect(`/admin/complaints/${complaintId}?error=${encodeURIComponent("Uphold the complaint before banning the account.")}`);
  }
  if (reason.length < 5) {
    redirect(`/admin/complaints/${complaintId}?error=${encodeURIComponent("Write the reason for the ban first.")}`);
  }

  await prisma.user.update({
    where: { id: complaint.store.ownerId },
    data: { bannedAt: new Date(), banReason: reason, bannedById: owner.id, banComplaintId: complaintId },
  });
  // The store leaves the public site at once. The row stays: the goods, the
  // orders and the evidence are all still there for the team.
  await prisma.store.update({ where: { id: complaint.store.id }, data: { status: "SUSPENDED", suspendedReason: reason } });
  await recordAudit({
    actorId: owner.id,
    action: "ACCOUNT_BANNED",
    targetType: "USER",
    targetId: complaint.store.ownerId,
    details: { store: complaint.store.name, complaintId, reason },
  });
  revalidatePath(`/admin/complaints/${complaintId}`);
  revalidatePath("/search");
  redirect(`/admin/complaints/${complaintId}?ok=${encodeURIComponent("The account is banned and the store is off the site.")}`);
}

export default async function ComplaintDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const owner = await requireAdmin("COMPLAINTS");
  const { id } = await params;
  const { ok, error } = await searchParams;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: {
      id: true, subject: true, body: true, status: true, createdAt: true, decisionNote: true, decidedAt: true,
      releasedFront: true, releasedBack: true, releasedAt: true,
      store: { select: { id: true, name: true, slug: true, idFrontPath: true, idBackPath: true, ownerId: true, owner: { select: { bannedAt: true, banReason: true } } } },
      complainantId: true,
    },
  });
  if (!complaint) redirect("/admin/complaints");

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search complaints">
      <PageTitle title={complaint.subject} subtitle={`${complaint.store.name} · ${formatDateTimeLatin(complaint.createdAt)}`} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {ok ? <Alert tone="ok">{ok}</Alert> : null}

      <Card>
        <CardHead title="Complaint" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", whiteSpace: "pre-wrap" }}>{complaint.body}</p>
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
          Complainant: account number {complaint.complainantId.slice(0, 8)}… — their details are not shown to the merchant.
        </p>
      </Card>

      <Card>
        <CardHead title="ID card photos" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
            Showing them to the complainant cannot be undone. If you are not sure, reject now and read the paperwork first.
          </p>
          <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
            {complaint.store.idFrontPath ? <a className="gx-link" href={`/admin/stores/${complaint.store.id}/identity/front`} target="_blank" rel="noreferrer">Review the front</a> : <span>No front uploaded</span>}
            {complaint.store.idBackPath ? <a className="gx-link" href={`/admin/stores/${complaint.store.id}/identity/back`} target="_blank" rel="noreferrer">Review the back</a> : <span>No back uploaded</span>}
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title={complaint.store.owner.bannedAt ? "This account is banned" : "Ban the store owner"} />
        <div style={{ padding: "0 var(--s-3) var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
          {complaint.store.owner.bannedAt ? (
            <>
              <Alert tone="warn">
                Banned {formatDateTimeLatin(complaint.store.owner.bannedAt)}. Reason on record: {complaint.store.owner.banReason || "—"}. The account and its papers are kept, the store is off the site.
              </Alert>
              <form action={banStoreOwner} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                <input type="hidden" name="complaintId" value={complaint.id} />
                <input type="hidden" name="lift" value="true" />
                <input name="reason" required minLength={5} placeholder="Why the ban is being lifted" className="gx-input" style={{ flex: "1 1 260px" }} />
                <Button type="submit" variant="secondary">Lift the ban</Button>
              </form>
            </>
          ) : (
            <form action={banStoreOwner} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
              <input type="hidden" name="complaintId" value={complaint.id} />
              <input name="reason" required minLength={5} placeholder="The reason, kept on the record" className="gx-input" style={{ flex: "1 1 260px" }} />
              <Button type="submit" variant="secondary">Ban the owner and remove the store</Button>
            </form>
          )}
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
            Two separate decisions on the same complaint: showing the ID photos to the complainant is above, and banning is here. Banning needs an upheld complaint and a written reason, and it never deletes the account — the papers stay, because they are the evidence.
          </p>
        </div>
      </Card>

      <Card>
        <CardHead title="Decision" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          {complaint.status !== "OPEN" ? (
            <Alert tone="ok">
              Decided: {complaint.status === "UPHELD" ? "Upheld" : "Rejected"} · {complaint.decidedAt ? formatDateTimeLatin(complaint.decidedAt) : ""}
              {complaint.releasedFront || complaint.releasedBack ? " · the ID photos were shown to the complainant" : " · no photos were shown"}
            </Alert>
          ) : (
            <form action={decide} style={{ display: "grid", gap: "var(--s-2)", maxWidth: 520 }}>
              <input type="hidden" name="id" value={complaint.id} />
              <label>Decision
                <select name="decision" className="gx-input" style={{ marginTop: 6 }} defaultValue="UPHELD">
                  <option value="UPHELD">Uphold the complaint</option>
                  <option value="DISMISSED">Reject the complaint</option>
                </select>
              </label>
              <label>Decision note
                <textarea name="note" rows={3} className="gx-input" style={{ marginTop: 6 }} />
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="checkbox" name="releaseFront" /> Show the front photo to the complainant
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="checkbox" name="releaseBack" /> Show the back photo to the complainant
              </label>
              <label>To confirm, type &quot;I approve showing the ID card&quot;
                <input name="confirm" className="gx-input" style={{ marginTop: 6 }} />
              </label>
              <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                <Button type="submit">Uphold the complaint</Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </Shell>
  );
}
