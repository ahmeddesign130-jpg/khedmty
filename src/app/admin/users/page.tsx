import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { guardUserMutation } from "@/lib/owner-protection";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTimeLatin } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* The platform owner's view of every account: who is on the platform, what they
   are, and whether they can sign in. Roles are changed here, one account at a
   time, and the owner record itself is not editable from this screen — the
   server refuses it even if the form is posted by hand. */

const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: "Customer",
  PROVIDER: "Service provider",
  MERCHANT: "Merchant",
  STORE_MANAGER: "Store manager",
  CASHIER: "Cashier",
  SUPER_ADMIN: "Platform team",
};

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active",
  PENDING: "Awaiting activation",
  SUSPENDED: "Suspended",
};

/* SUPER_ADMIN is deliberately not assignable from this screen: adding an
   administrator is its own decision with its own guard. */
const roleSchema = z.enum(["CUSTOMER", "PROVIDER", "MERCHANT", "STORE_MANAGER", "CASHIER"]);
const statusSchema = z.enum(["ACTIVE", "PENDING", "SUSPENDED"]);

async function updateUser(formData: FormData) {
  "use server";
  const owner = await requireAdmin("USERS");

  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ADMIN_USER_UPDATE"), { limit: 60, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/users?error=${encodeURIComponent("Too many attempts in a short time. Wait a moment.")}`);
  }

  const userId = String(formData.get("userId") || "");
  if (!userId) redirect(`/admin/users?error=${encodeURIComponent("No account was given.")}`);

  // The owner record is refused here, before anything is written.
  const guard = await guardUserMutation({ targetId: userId });
  if (!guard.ok) redirect(`/admin/users?error=${encodeURIComponent(guard.message)}`);

  const role = roleSchema.safeParse(String(formData.get("role") || ""));
  const status = statusSchema.safeParse(String(formData.get("status") || ""));
  if (!role.success && !status.success) redirect(`/admin/users?error=${encodeURIComponent("Unknown change.")}`);

  const before = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  if (!before) redirect(`/admin/users?error=${encodeURIComponent("That account does not exist.")}`);

  await prisma.user.update({
    where: { id: userId },
    data: {
      ...(role.success ? { role: role.data } : {}),
      ...(status.success ? { status: status.data } : {}),
    },
  });

  await recordAudit({
    actorId: owner.id,
    action: role.success ? "USER_ROLE_CHANGE" : "USER_STATUS_CHANGE",
    targetType: "USER",
    targetId: userId,
    details: {
      before: { role: before.role, status: before.status },
      after: { role: role.success ? role.data : before.role, status: status.success ? status.data : before.status },
    },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  redirect(`/admin/users?ok=${role.success ? "role" : "status"}`);
}

export default async function AdminUsers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; ok?: string; error?: string }>;
}) {
  const owner = await requireAdmin("USERS");
  const params = await searchParams;

  const query = (params.q || "").trim();
  const roleFilter = roleSchema.safeParse(params.role || "");
  const statusFilter = statusSchema.safeParse(params.status || "");

  const where: Prisma.UserWhereInput = {};
  if (query) {
    where.OR = [
      { email: { contains: query, mode: "insensitive" } },
      { displayName: { contains: query } },
    ];
  }
  if (roleFilter.success) where.role = roleFilter.data;
  if (statusFilter.success) where.status = statusFilter.data;

  const [users, byRole, total, settings] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        status: true,
        createdAt: true,
        store: { select: { name: true, slug: true, status: true } },
      },
    }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count(),
    prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } }),
  ]);

  const countOf = (role: string) => byRole.find((row) => row.role === role)?._count._all ?? 0;
  const ownerEmail = (settings?.ownerEmail || "").trim().toLowerCase();

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search by email or name">
      <PageTitle
        title="Accounts and stores"
        subtitle={`${total} accounts on the platform. The role and the status change from here, and the owner account is protected from any change.`}
      />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">The change was written to the audit log.</Alert> : null}

      <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "0 0 var(--s-2)" }}>
        {Object.keys(ROLE_LABEL).map((role) => (
          <Chip key={role} tone={role === "SUPER_ADMIN" ? "info" : "neutral"}>
            {ROLE_LABEL[role]} · {countOf(role)}
          </Chip>
        ))}
      </div>

      {/* The filters live in the results card: a separate card above it pushed
          every row below the fold on a laptop screen. */}
      <Card>
        <CardHead title={`Results (${users.length})`} />
        <form
          action="/admin/users"
          method="GET"
          style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", padding: "0 var(--s-3) var(--s-2)", alignItems: "center" }}
        >
          <input
            name="q"
            defaultValue={query}
            placeholder="Email or name"
            aria-label="Search by email or name"
            style={{ flex: "1 1 220px", padding: "8px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}
          />
          <select name="role" defaultValue={roleFilter.success ? roleFilter.data : ""} aria-label="Role" style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}>
            <option value="">All roles</option>
            {Object.keys(ROLE_LABEL).map((role) => (
              <option key={role} value={role}>{ROLE_LABEL[role]}</option>
            ))}
          </select>
          <select name="status" defaultValue={statusFilter.success ? statusFilter.data : ""} aria-label="Status" style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid var(--field-border)" }}>
            <option value="">All statuses</option>
            {Object.keys(STATUS_LABEL).map((status) => (
              <option key={status} value={status}>{STATUS_LABEL[status]}</option>
            ))}
          </select>
          <Button type="submit" variant="secondary">View</Button>
        </form>
        {users.length === 0 ? (
          <EmptyState icon="users" title="No matching accounts" body="Try a wider search or clear the filter." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            {users.map((user) => {
              const isOwnerRow = user.role === "SUPER_ADMIN" || (ownerEmail !== "" && user.email.toLowerCase() === ownerEmail);
              return (
                <div key={user.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{user.displayName}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{user.email}</span>
                    <Chip tone={user.role === "SUPER_ADMIN" ? "info" : "neutral"}>{ROLE_LABEL[user.role] ?? user.role}</Chip>
                    <Chip tone={user.status === "ACTIVE" ? "ok" : user.status === "SUSPENDED" ? "danger" : "warn"}>
                      {STATUS_LABEL[user.status] ?? user.status}
                    </Chip>
                    {user.store ? (
                      <span style={{ fontSize: "var(--text-sm)" }}>
                        Store: {user.store.name} ({user.store.slug})
                      </span>
                    ) : null}
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                      {formatDateTimeLatin(user.createdAt)}
                    </span>
                  </div>

                  {isOwnerRow ? (
                    <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      The platform owner account: no screen can change its role, status or email, or delete it.
                    </p>
                  ) : (
                    <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                      <form action={updateUser} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
                        <input type="hidden" name="userId" value={user.id} />
                        <select name="role" defaultValue={user.role} aria-label={`Role for ${user.email}`} style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid var(--border)" }}>
                          {Object.keys(ROLE_LABEL)
                            .filter((role) => role !== "SUPER_ADMIN")
                            .map((role) => (
                              <option key={role} value={role}>{ROLE_LABEL[role]}</option>
                            ))}
                        </select>
                        <Button type="submit" variant="secondary">Save the role</Button>
                      </form>
                      <form action={updateUser}>
                        <input type="hidden" name="userId" value={user.id} />
                        <input type="hidden" name="status" value={user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                        <Button type="submit" variant={user.status === "ACTIVE" ? "secondary" : "primary"}>
                          {user.status === "ACTIVE" ? "Suspend the account" : "Activate the account"}
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </Shell>
  );
}
