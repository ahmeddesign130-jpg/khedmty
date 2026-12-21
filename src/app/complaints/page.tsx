import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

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
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 760, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>شكاواي</h1>
          <p style={{ color: "var(--ink-muted)", marginBottom: "var(--s-4)" }}>
            الشكوى تُراجع من الإدارة. لو قررت الإدارة إظهار بيانات المتجر الرسمية لك، هتظهر هنا داخل الموقع فقط.
          </p>
          {complaints.length === 0 ? (
            <p style={{ color: "var(--ink-muted)" }}>لا توجد شكاوى.</p>
          ) : (
            <ul style={{ display: "grid", gap: "var(--s-2)" }}>
              {complaints.map((complaint) => (
                <li key={complaint.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: 6 }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{complaint.subject}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{complaint.store.name}</span>
                    <span style={{ marginInlineStart: "auto", fontSize: "var(--text-sm)", fontWeight: 700 }}>
                      {complaint.status === "OPEN" ? "تحت المراجعة" : complaint.status === "UPHELD" ? "تم تأييدها" : "لم يتم تأييدها"}
                    </span>
                  </div>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{formatDateTime(complaint.createdAt)}</span>
                  {complaint.releasedFront || complaint.releasedBack ? (
                    <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                      {complaint.releasedFront ? <a className="gx-link" href={`/complaints/${complaint.id}/identity/front`} target="_blank" rel="noreferrer">صورة البطاقة: الوش</a> : null}
                      {complaint.releasedBack ? <a className="gx-link" href={`/complaints/${complaint.id}/identity/back`} target="_blank" rel="noreferrer">صورة البطاقة: الضهر</a> : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <p style={{ marginTop: "var(--s-4)" }}><Link href="/" className="gx-link">العودة للرئيسية</Link></p>
        </div>
      </div>
    </main>
  );
}
