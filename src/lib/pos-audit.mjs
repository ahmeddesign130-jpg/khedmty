/**
 * Audit rows for the POS.
 *
 * Every POS mutation writes one, in the same transaction as the change it
 * records, so a change and its evidence can never disagree. AuditLog.details is
 * a text column, so callers pass an object and this serialises it; that keeps
 * every row for the same action shaped the same way.
 */

const TARGET_TYPES = new Set([
  "SALE",
  "PRODUCT",
  "CATEGORY",
  "STOCK",
  "PURCHASE",
  "EXPENSE",
  "SUPPLIER",
  "SETTINGS",
  "STAFF",
  "SHIFT",
]);

export function buildAuditRecord({ action, actorId, targetType, targetId, details }) {
  if (!action) throw new RangeError("AUDIT_ACTION_REQUIRED");
  if (!actorId) throw new RangeError("AUDIT_ACTOR_REQUIRED");
  if (!targetId) throw new RangeError("AUDIT_TARGET_REQUIRED");
  if (!TARGET_TYPES.has(targetType)) throw new RangeError("AUDIT_TARGET_TYPE_INVALID");
  return {
    action,
    actorId,
    targetType,
    targetId,
    details: details === undefined || details === null ? null : JSON.stringify(details),
  };
}
