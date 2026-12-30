import { redirect } from "next/navigation";
import { withStoreRetry } from "@/lib/session-retry.mjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isOwnerRecord } from "@/lib/owner-guard.mjs";
import { canAccessAdmin, resolveOwnerEmails } from "@/lib/admin-access.mjs";

/**
 * The admin area belongs to the platform owner and to the admins he adds.
 *
 * Two different questions, deliberately kept apart:
 *   * requireOwner() is for the screens that only the owner may open: settings,
 *     security, the account reset. Nobody else, ever.
 *   * requireAdmin(permission) is for the operating screens: merchants, users,
 *     orders, receipts, complaints, reports. The owner opens all of them; an
 *     admin opens the ones he was granted.
 *
 * The check happens before a page loads any data, and it reads the account from
 * the database rather than trusting the session cookie, so revoking a grant
 * takes effect on the next request.
 */

export type AdminPermission = "STORES" | "USERS" | "ORDERS" | "PAYMENTS" | "COMPLAINTS" | "REPORTS";

export async function requireOwner() {
  const session = await getCurrentUser();
  if (!session) redirect("/login");

  const account = await withStoreRetry(
    () =>
      prisma.user.findUnique({
        where: { id: session.id },
        select: { id: true, email: true, role: true, status: true, displayName: true, adminPermissions: true },
      }),
    { label: "owner_account" },
  );
  if (!account || account.status !== "ACTIVE") redirect("/login");
  if (account.role !== "SUPER_ADMIN") redirect("/account");

  const settings = await withStoreRetry(
    () => prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } }),
    { label: "platform_settings" },
  );
  const ownerEmails = resolveOwnerEmails(settings?.ownerEmail);

  // The owner is an address. An admin is not the owner, so the owner-only
  // screens (settings, security, the account reset) stay closed to him.
  if (!isOwnerRecord({ email: account.email }, ownerEmails)) redirect("/admin");

  return {
    id: account.id,
    email: account.email,
    role: account.role,
    status: account.status,
    displayName: account.displayName,
    adminPermissions: account.adminPermissions,
    isOwner: true,
  };
}

export async function requireAdmin(permission?: AdminPermission) {
  const session = await getCurrentUser();
  if (!session) redirect("/login");

  const account = await withStoreRetry(
    () =>
      prisma.user.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          displayName: true,
          adminPermissions: true,
        },
      }),
    { label: "admin_account" },
  );
  if (!account || account.status !== "ACTIVE") redirect("/login");

  const settings = await withStoreRetry(
    () => prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } }),
    { label: "platform_settings" },
  );
  const ownerEmails = resolveOwnerEmails(settings?.ownerEmail);
  const owner = isOwnerRecord({ email: account.email }, ownerEmails);

  if (account.role !== "SUPER_ADMIN") redirect("/account");
  if (permission && !canAccessAdmin({ role: account.role, email: account.email, permissions: account.adminPermissions }, permission, ownerEmails, isOwnerRecord)) {
    // A screen this account may not open says so, on the console, instead of
    // returning them to the dashboard with no explanation.
    redirect("/admin?denied=1");
  }

  return {
    id: account.id,
    email: account.email,
    role: account.role,
    status: account.status,
    displayName: account.displayName,
    adminPermissions: account.adminPermissions,
    isOwner: owner,
  };
}
