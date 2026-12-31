import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Identity documents | Togarya", robots: { index: false, follow: false } };

/**
 * Every person's papers, in one place: the merchant, the store's staff, the مندوب
 * and the دليفري. Verifying means an admin opened the selfie beside the ID and
 * judged the two faces the same person — by eye. Nothing here claims a machine
 * compared them.
 */
async function decideIdentity(formData: FormData) {
  "use server";
  const owner = await requireAdmin("USERS");
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "PERSON_ID_VERIFY"), { limit: 60, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/identity?error=${encodeURIComponent("Too many attempts in a short time.")}`);
  }

  const userId = String(formData.get("userId") || "");
  const decision = String(formData.get("decision") || "");
  const note = String(formData.get("note") || "").trim();

  const person = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, displayName: true, email: true, idFrontPath: true, idBackPath: true, selfiePath: true },
  });
  if (!person) redirect(`/admin/identity?error=${encodeURIComponent("That account does not exist.")}`);
  if (!person.idFrontPath || !person.idBackPath || !person.selfiePath) {
    redirect(`/admin/identity?error=${encodeURIComponent("This account has not uploaded all three photos.")}`);
  }
  if (decision === "REJECT" && note.length < 5) {
    redirect(`/admin/identity?error=${encodeURIComponent("Write what is wrong before rejecting.")}`);
  }

  await prisma.user.update({
    where: { id: person.id },
    data:
      decision === "REJECT"
        ? { idVerifiedAt: null, idVerifiedById: null, idVerifyNote: note }
        : { idVerifiedAt: new Date(), idVerifiedById: owner.id, idVerifyNote: note || null },
  });
  await recordAudit({
    actorId: owner.id,
    action: decision === "REJECT" ? "PERSON_ID_REJECTED" : "PERSON_ID_VERIFIED",
    targetType: "USER",
    targetId: person.id,
    details: { email: person.email, note },
  });
  revalidatePath("/admin/identity");
  redirect(`/admin/identity?ok=${encodeURIComponent(decision === "REJECT" ? "Rejected, with the reason on record." : "Verified. The check was done by eye against the ID.")}`);
}

export default async function AdminIdentity({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const owner = await requireAdmin("USERS");
  const { ok, error } = await searchParams;

  const people = await prisma.user.findMany({
    where: { OR: [{ idSubmittedAt: { not: null } }, { idVerifiedAt: { not: null } }] },
    orderBy: [{ idVerifiedAt: "asc" }, { idSubmittedAt: "desc" }],
    take: 60,
    select: {
      id: true, displayName: true, email: true, role: true,
      idSubmittedAt: true, idVerifiedAt: true, idVerifyNote: true,
      idFrontPath: true, idBackPath: true, selfiePath: true,
    },
  });

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle title="Identity documents" subtitle="Each person's own papers, separate from their store's." />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {ok ? <Alert tone="ok">{ok}</Alert> : null}

      <Card>
        <CardHead title="What verifying means" />
        <p style={{ padding: "0 var(--s-3) var(--s-3)", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
          Open the ID front, the ID back and the selfie, and judge whether the face in the selfie is the face on the ID. That is the check: a person
          looking, not a machine. It catches a borrowed name and a stolen document; it does not prove a document is genuine, and the badge never says it does.
          Every open is written to the audit log.
        </p>
      </Card>

      <Card>
        <CardHead title="Submitted papers" />
        {people.length === 0 ? (
          <EmptyState icon="users" title="Nothing submitted yet" body="A person's ID photos and selfie appear here once they upload them." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {people.map((person) => (
              <div key={person.id} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-2) 0", borderBottom: "1px solid var(--line-soft)" }}>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{person.displayName || person.email}</strong>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{person.email}</span>
                  <Chip tone="neutral">{person.role}</Chip>
                  {person.idVerifiedAt ? <Chip tone="ok">Verified {formatDateTimeLatin(person.idVerifiedAt)}</Chip> : <Chip tone="warn">Awaiting review</Chip>}
                </div>
                <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", fontSize: "var(--text-sm)" }}>
                  {person.idFrontPath ? <Link className="gx-link" href={`/admin/identity/${person.id}/front`} target="_blank">ID front</Link> : <span>No front</span>}
                  {person.idBackPath ? <Link className="gx-link" href={`/admin/identity/${person.id}/back`} target="_blank">ID back</Link> : <span>No back</span>}
                  {person.selfiePath ? <Link className="gx-link" href={`/admin/identity/${person.id}/selfie`} target="_blank">Selfie</Link> : <span>No selfie</span>}
                </div>
                {person.idVerifyNote ? (
                  <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>Note: {person.idVerifyNote}</p>
                ) : null}
                <form action={decideIdentity} style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <input type="hidden" name="userId" value={person.id} />
                  <input name="note" placeholder="What you saw (required to reject)" className="gx-input" style={{ flex: "1 1 240px" }} />
                  <button type="submit" name="decision" value="VERIFY" className="gx-btn gx-btn-secondary">I compared them: verify</button>
                  <button type="submit" name="decision" value="REJECT" className="gx-btn gx-btn-secondary">Reject</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Shell>
  );
}
