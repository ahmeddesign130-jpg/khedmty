import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/admin";
import { guardUserMutation } from "@/lib/owner-protection";
import { recordAudit } from "@/lib/audit";
import { isOwnerRecord } from "@/lib/owner-guard.mjs";
import { ADMIN_PERMISSIONS, normalisePermissions, resolveOwnerEmails } from "@/lib/admin-access.mjs";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* Admins and their sections.
 *
 * The owner is an address: his row is shown here and refused by the server
 * whatever the form posts. Everyone else with the admin role is an ordinary
 * admin who can be given sections, have them changed, or be removed. Every
 * change is written to the audit log with the before and after grants. */

const PERMISSION_LABEL: Record<string, string> = {
  STORES: "Stores and subscriptions",
  USERS: "Accounts",
  ORDERS: "Orders",
  PAYMENTS: "Payments and receipts",
  COMPLAINTS: "Complaints",
  REPORTS: "Reports",
};

async function manageAdmin(formData: FormData) {
  "use server";
  const owner = await requireOwner();

  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ADMIN_ROLES"), { limit: 30, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/administrators?error=${encodeURIComponent("Too many attempts in a short time. Wait a moment.")}`);
  }

  const action = String(formData.get("action") || "");
  // redirect() is typed never, so control flow narrows after each of these.
  const failUrl = (message: string) => `/admin/administrators?error=${encodeURIComponent(message)}`;

  if (action === "grant") {
    const email = String(formData.get("email") || "").trim().toLowerCase();
    if (!email) redirect(failUrl("Enter the account email first."));
    const target = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
    if (!target) redirect(failUrl("There is no account with this email. Create the account first, then give it admin access."));

    const guard = await guardUserMutation({ targetId: target.id });
    if (!guard.ok) redirect(failUrl(guard.message));

    const permissions = normalisePermissions(formData.getAll("permissions").map(String));
    if (permissions.length === 0) redirect(failUrl("Choose at least one section."));

    await prisma.user.update({ where: { id: target.id }, data: { role: "SUPER_ADMIN", adminPermissions: permissions } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_GRANTED",
      targetType: "USER",
      targetId: target.id,
      details: { email, permissions },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("The admin was added.")}`);
  }

  const userId = String(formData.get("userId") || "");
  if (!userId) redirect(failUrl("No account was given."));

  const guard = await guardUserMutation({ targetId: userId });
  if (!guard.ok) redirect(failUrl(guard.message));

  const before = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, adminPermissions: true, email: true } });
  if (!before) redirect(failUrl("That account does not exist."));

  if (action === "permissions") {
    const permissions = normalisePermissions(formData.getAll("permissions").map(String));
    await prisma.user.update({ where: { id: userId }, data: { adminPermissions: permissions } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_PERMISSIONS_CHANGED",
      targetType: "USER",
      targetId: userId,
      details: { before: before.adminPermissions, after: permissions },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("Permissions updated.")}`);
  }

  if (action === "revoke") {
    await prisma.user.update({ where: { id: userId }, data: { role: "CUSTOMER", adminPermissions: [] } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_REVOKED",
      targetType: "USER",
      targetId: userId,
      details: { before: { role: before.role, permissions: before.adminPermissions } },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("Admin access removed from the account.")}`);
  }

  redirect(failUrl("Unknown request."));
}

export default async function AdminAdministrators({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const owner = await requireOwner();
  const params = await searchParams;

  const [admins, settings] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { id: true, email: true, displayName: true, status: true, adminPermissions: true, createdAt: true },
    }),
    prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } }),
  ]);

  const ownerEmails = resolveOwnerEmails(settings?.ownerEmail);

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <PageTitle
        title="Admins and permissions"
        subtitle="Who can open the admin console, and which section each one gets. The owner account is protected by its email, not by its role."
      />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">{params.ok}</Alert> : null}

      <Card>
        <CardHead title={`Admins (${admins.length})`} />
        {admins.length === 0 ? (
          <EmptyState icon="users" title="No admins" body="Add an admin by email and choose the sections they open." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {admins.map((admin) => {
              const isOwner = isOwnerRecord({ email: admin.email }, ownerEmails);
              return (
                <div key={admin.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{admin.displayName}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{admin.email}</span>
                    {isOwner ? <Chip tone="info">Platform owner</Chip> : <Chip tone="neutral">Admin</Chip>}
                    <Chip tone={admin.status === "ACTIVE" ? "ok" : "danger"}>{admin.status === "ACTIVE" ? "Active" : "Suspended"}</Chip>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                      {formatDateTimeLatin(admin.createdAt)}
                    </span>
                  </div>

                  {isOwner ? (
                    <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      The owner opens every section, and no screen can change their role, permissions, status or email, or delete them.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: "var(--s-2)" }}>
                      <form action={manageAdmin} style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                        <input type="hidden" name="action" value="permissions" />
                        <input type="hidden" name="userId" value={admin.id} />
                        {ADMIN_PERMISSIONS.map((permission) => (
                          <label key={permission} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: "var(--text-sm)" }}>
                            <input
                              type="checkbox"
                              name="permissions"
                              value={permission}
                              defaultChecked={admin.adminPermissions.includes(permission)}
                            />
                            {PERMISSION_LABEL[permission]}
                          </label>
                        ))}
                        <Button type="submit" variant="secondary">Save permissions</Button>
                      </form>
                      <form action={manageAdmin}>
                        <input type="hidden" name="action" value="revoke" />
                        <input type="hidden" name="userId" value={admin.id} />
                        <Button type="submit" variant="secondary">Remove admin access</Button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="Add admin" />
        <form action={manageAdmin} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
          <input type="hidden" name="action" value="grant" />
          <input
            name="email"
            type="email"
            placeholder="Email of an existing account"
            aria-label="Account email"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
            {ADMIN_PERMISSIONS.map((permission) => (
              <label key={permission} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: "var(--text-sm)" }}>
                <input type="checkbox" name="permissions" value={permission} />
                {PERMISSION_LABEL[permission]}
              </label>
            ))}
          </div>
          <Button type="submit">Add the admin</Button>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
            The account has to exist on the platform first. Settings, security and data deletion stay with the owner alone.
          </p>
        </form>
      </Card>
    </Shell>
  );
}
