import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, PageTitle } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/pos-time.mjs";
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

export default async function ComplaintDetail({ params }: { params: Promise<{ id: string }> }) {
  const owner = await requireAdmin("COMPLAINTS");
  const { id } = await params;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: {
      id: true, subject: true, body: true, status: true, createdAt: true, decisionNote: true, decidedAt: true,
      releasedFront: true, releasedBack: true, releasedAt: true,
      store: { select: { id: true, name: true, slug: true, idFrontPath: true, idBackPath: true } },
      complainantId: true,
    },
  });
  if (!complaint) redirect("/admin/complaints");

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search complaints">
      <PageTitle title={complaint.subject} subtitle={`${complaint.store.name} · ${formatDateTime(complaint.createdAt)}`} />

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
        <CardHead title="Decision" />
        <div style={{ padding: "0 var(--s-3) var(--s-3)" }}>
          {complaint.status !== "OPEN" ? (
            <Alert tone="ok">
              Decided: {complaint.status === "UPHELD" ? "Upheld" : "Rejected"} · {complaint.decidedAt ? formatDateTime(complaint.decidedAt) : ""}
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
