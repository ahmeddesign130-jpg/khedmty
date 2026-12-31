import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Card, CardHead, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

export default async function AdminComplaints() {
  const owner = await requireAdmin("COMPLAINTS");
  const complaints = await prisma.complaint.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
    select: {
      id: true, subject: true, status: true, createdAt: true, releasedFront: true, releasedBack: true,
      store: { select: { id: true, name: true } },
    },
  });

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search complaints">
      <PageTitle title="Complaints" subtitle="Every complaint is read before any decision. Showing the ID photos is a separate decision, and it is recorded." />
      <Card>
        <CardHead title={`Complaints (${complaints.length})`} />
        {complaints.length === 0 ? (
          <EmptyState icon="check" title="No complaints" body="Any new complaint from a customer or a courier appears here." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {complaints.map((complaint) => (
              <div key={complaint.id} className="gx-card" style={{ padding: "var(--s-3)", display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                <strong>{complaint.subject}</strong>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{complaint.store.name}</span>
                <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTimeLatin(complaint.createdAt)}</span>
                <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
                  {complaint.status === "OPEN" ? "Open" : complaint.status === "UPHELD" ? "Upheld" : "Rejected"}
                </span>
                <Link className="gx-link" href={`/admin/complaints/${complaint.id}`} style={{ marginInlineStart: "auto" }}>Open</Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
