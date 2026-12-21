// The platform owner is immutable from the product's own admin surfaces. This is
// the decision, kept pure so it can be tested without a database and used by
// every route that can touch a user row.
//
// Nobody may delete, disable, demote, re-role or change the email of the owner.
// Adding people with permissions is fine; touching the owner is not.

export class OwnerProtectedError extends Error {
  constructor(message = "لا يمكن تعديل حساب مالك المنصة.") {
    super(message);
    this.name = "OwnerProtectedError";
    this.code = "OWNER_PROTECTED";
  }
}

/** Is this user record the platform owner, by role or by configured address? */
export function isOwnerRecord(target, ownerEmails) {
  if (!target) return false;
  if (target.role === "SUPER_ADMIN") return true;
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
