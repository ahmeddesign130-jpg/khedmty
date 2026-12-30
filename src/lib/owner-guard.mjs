// The platform owner is immutable from the product's own admin surfaces. This is
// the decision, kept pure so it can be tested without a database and used by
// every route that can touch a user row.
//
// The owner is an address, not a role. An admin is a SUPER_ADMIN who is not that
// address: he can be added, demoted, suspended and removed by the owner, because
// otherwise the first admin added could never be undone. The only row nobody may
// delete, disable, demote, re-role or change the email of is the owner's own.

export class OwnerProtectedError extends Error {
  constructor(message = "لا يمكن تعديل حساب مالك المنصة.") {
    super(message);
    this.name = "OwnerProtectedError";
    this.code = "OWNER_PROTECTED";
  }
}

/**
 * Is this user record the platform owner?
 *
 * By address only. A SUPER_ADMIN is an admin, not the owner: the role grants the
 * section it was given, the address is what cannot be touched. When no address
 * is configured at all the caller's fallback list is what decides, and the
 * default in that list is the product's own owner address.
 */
export function isOwnerRecord(target, ownerEmails) {
  if (!target) return false;
  const email = String(target.email || "").trim().toLowerCase();
  if (!email) return false;
  for (const candidate of ownerEmails || []) {
    if (String(candidate || "").trim().toLowerCase() === email) return true;
  }
  return false;
}

/**
 * Which fields an edit is trying to change. Any owner-sensitive field in the
 * list makes the whole edit refused, whatever the caller intended.
 */
const SENSITIVE_FIELDS = ["role", "status", "email", "passwordHash", "delete"];

export function touchesOwner(target, changes, ownerEmails) {
  if (!isOwnerRecord(target, ownerEmails)) return false;
  const keys = Object.keys(changes || {});
  return keys.some((key) => SENSITIVE_FIELDS.includes(key));
}

export function assertNotOwner(target, changes, ownerEmails) {
  if (touchesOwner(target, changes, ownerEmails)) throw new OwnerProtectedError();
  return true;
}
