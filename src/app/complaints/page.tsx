import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "My complaints | Togarya", robots: { index: false, follow: false } };

export default async function ComplaintsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const complaints = await prisma.complaint.findMany({
    where: { complainantId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      subject: true,
      status: true,
      createdAt: true,
      releasedFront: true,
      releasedBack: true,
      store: { select: { name: true, slug: true } },
    },
  });

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div style={{ display: "flex", alignItems: "center", maxWidth: 760, margin: "0 auto var(--s-3)" }}>
          <Link href="/" className="gx-brand" aria-label="Togarya">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
            <span>Togarya</span>
          </Link>
          <Link className="gx-link" href="/account" style={{ marginInlineStart: "auto" }}>My account</Link>
        </div>
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>My complaints</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            The team reviews the complaint. If the team decides to show you the official store details, they appear here, inside the site only.
          </p>
          {complaints.length === 0 ? (
            <p style={{ color: "var(--ink-muted)" }}>No complaints.</p>
          ) : (
            <ul style={{ display: "grid", gap: "var(--s-2)" }}>
              {complaints.map((complaint) => (
                <li key={complaint.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: 6 }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{complaint.subject}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{complaint.store.name}</span>
                    <span style={{ marginInlineStart: "auto", fontSize: "var(--text-sm)", fontWeight: 700 }}>
                      {complaint.status === "OPEN" ? "Under review" : complaint.status === "UPHELD" ? "Upheld" : "Not upheld"}
                    </span>
                  </div>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(complaint.createdAt)}</span>
                  {complaint.releasedFront || complaint.releasedBack ? (
                    <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                      {complaint.releasedFront ? <a className="gx-link" href={`/complaints/${complaint.id}/identity/front`} target="_blank" rel="noreferrer">ID card: front</a> : null}
                      {complaint.releasedBack ? <a className="gx-link" href={`/complaints/${complaint.id}/identity/back`} target="_blank" rel="noreferrer">ID card: back</a> : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <p style={{ marginTop: "var(--s-4)" }}><Link href="/" className="gx-link">Back to home</Link></p>
        </div>
      </div>
    </main>
  );
}
