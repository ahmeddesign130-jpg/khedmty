// Who may open which part of the admin area.
//
// Two rules, deliberately separate:
//   * The owner is an address, not a role. The only row nobody may touch is the
//     account whose email is the resolved owner address.
//   * An admin is a SUPER_ADMIN account that is not the owner. An admin opens
//     only the sections he was granted; the owner opens everything.
//
// This is a pure decision so it can be tested without a database, and so the
// screens and the routes ask the same question.

export const ADMIN_PERMISSIONS = ["STORES", "USERS", "ORDERS", "PAYMENTS", "COMPLAINTS", "REPORTS"];

/**
 * The addresses that own the platform, most specific first: the stored setting,
 * then the deployment variable, then the code default. Kept here so the guard
 * and the sign-in path cannot disagree about who the owner is.
 */
export function resolveOwnerEmails(settingEmail) {
  return [
    settingEmail || "",
    process.env.PRIMARY_ADMIN_EMAIL || "ahmeddesign130@gmail.com",
    ...(process.env.OWNER_EMAILS || "").split(","),
  ]
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean);
}

/** Does this account hold at least one of the granted sections, or all of them as owner? */
export function canAccessAdmin(account, permission, ownerEmails, isOwnerRecord) {
  if (!account) return false;
  if (account.role !== "SUPER_ADMIN") return false;
  if (isOwnerRecord({ email: account.email }, ownerEmails)) return true;
  if (!permission) return true;
  return Array.isArray(account.permissions) && account.permissions.includes(permission);
}

/** Is this a valid permission to grant? Anything else is dropped on save. */
export function normalisePermissions(values) {
  const wanted = new Set((values || []).map((value) => String(value || "").trim().toUpperCase()));
  return ADMIN_PERMISSIONS.filter((permission) => wanted.has(permission));
}
