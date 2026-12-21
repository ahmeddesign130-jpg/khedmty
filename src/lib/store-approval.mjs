/**
 * Approving a subscription receipt.
 *
 * The whole point of this module is that a payment is approved once and a paid
 * month is never lost. Two things make that true, and both happen inside one
 * transaction:
 *
 *  - the receipt is claimed with a conditional update, `status = PENDING`, and the
 *    approval stops if that update touched anything other than exactly one row, so
 *    the same receipt cannot be approved twice;
 *  - the store row is locked before its expiry is read, so two different receipts
 *    approved at the same moment extend from the same, up-to-date date instead of
 *    both extending from a stale one.
 *
 * Money is integer pounds everywhere, the same as the point of sale, and compared
 * exactly. Prices come from the plan row on the receipt, never from a literal.
 *
 * The transaction is passed in as `tx` so the rules can be tested against a fake
 * that reproduces both the double approval and the concurrent extension.
 */

import { approvalResult, STORE_STATUS } from "./subscription.mjs";

export const APPROVAL_REFUSAL = Object.freeze({
  NOT_AUTHORIZED: "NOT_AUTHORIZED",
  PAYMENT_NOT_FOUND: "PAYMENT_NOT_FOUND",
  PAYMENT_ALREADY_REVIEWED: "PAYMENT_ALREADY_REVIEWED",
  PAYMENT_INVALID: "PAYMENT_INVALID",
  STORE_SUSPENDED: "STORE_SUSPENDED",
  STORE_MISSING: "STORE_MISSING",
});

export class ApprovalError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = "ApprovalError";
    this.code = code;
    this.details = details;
    this.httpStatus =
      code === APPROVAL_REFUSAL.NOT_AUTHORIZED
        ? 403
        : code === APPROVAL_REFUSAL.PAYMENT_NOT_FOUND || code === APPROVAL_REFUSAL.STORE_MISSING
          ? 404
          : code === APPROVAL_REFUSAL.STORE_SUSPENDED
            ? 409
            : 409;
  }
}

function assertReviewer(reviewer) {
  if (!reviewer || reviewer.role !== "SUPER_ADMIN" || reviewer.status !== "ACTIVE") {
    throw new ApprovalError(APPROVAL_REFUSAL.NOT_AUTHORIZED);
  }
}

/**
 * Approve one receipt.
 *
 * @param {object} input
 * @param {string} input.paymentId
 * @param {{ id: string, role: string, status: string }} input.reviewer
 * @param {Date} [input.now]
 * @param {string} [input.note]
 * @param {object} tx the transaction, providing the five operations below
 * @returns {Promise<{ paymentId: string, storeId: string, status: string, subscriptionExpiresAt: Date }>}
 */
export async function approvePayment({ paymentId, reviewer, now = new Date(), note = null }, tx) {
  assertReviewer(reviewer);

  // 1. Claim the receipt. Only a PENDING receipt can be claimed, exactly once.
  const claimed = await tx.claimPendingPayment({ paymentId, reviewerId: reviewer.id, reviewedAt: now, note });
  if (claimed !== 1) {
    const exists = await tx.readPayment(paymentId);
    if (!exists) throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_NOT_FOUND);
    throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_ALREADY_REVIEWED, { status: exists.status });
  }

  const payment = await tx.readPayment(paymentId);
  if (!payment) throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_NOT_FOUND);
  if (!Number.isInteger(payment.monthsGranted) || payment.monthsGranted < 1 || !Number.isInteger(payment.amount) || payment.amount <= 0) {
    throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_INVALID, {
      amount: payment.amount,
      monthsGranted: payment.monthsGranted,
    });
  }

  // 2. Lock the store, then read it. The lock is what makes two concurrent
  // approvals extend in turn rather than both starting from the same date.
  await tx.lockStore(payment.storeId);
  const store = await tx.readStore(payment.storeId);
  if (!store) throw new ApprovalError(APPROVAL_REFUSAL.STORE_MISSING);
  if (store.status === STORE_STATUS.SUSPENDED) {
    throw new ApprovalError(APPROVAL_REFUSAL.STORE_SUSPENDED);
  }

  // 3. The store's transition is explicit and in the same transaction.
  const result = approvalResult({
    approvedAt: now,
    months: payment.monthsGranted,
    currentExpiry: store.subscriptionExpiresAt ? new Date(store.subscriptionExpiresAt) : null,
  });
  await tx.updateStore(payment.storeId, {
    status: result.status,
    subscriptionExpiresAt: result.subscriptionExpiresAt,
    activatedAt: store.activatedAt ?? result.activatedAt,
    activatedById: store.activatedById ?? reviewer.id,
  });

  return {
    paymentId,
    storeId: payment.storeId,
    status: result.status,
    subscriptionExpiresAt: result.subscriptionExpiresAt,
  };
}

/**
 * Reject one receipt. Same claim rule: only a PENDING receipt can be rejected, so
 * a rejection cannot overwrite an approval.
 */
export async function rejectPayment({ paymentId, reviewer, now = new Date(), reason }, tx) {
  assertReviewer(reviewer);
  if (!reason || !String(reason).trim()) {
    throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_INVALID, { reason: "missing" });
  }
  const claimed = await tx.claimPendingPayment({
    paymentId,
    reviewerId: reviewer.id,
    reviewedAt: now,
    note: String(reason).trim(),
    status: "REJECTED",
  });
  if (claimed !== 1) {
    const exists = await tx.readPayment(paymentId);
    if (!exists) throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_NOT_FOUND);
    throw new ApprovalError(APPROVAL_REFUSAL.PAYMENT_ALREADY_REVIEWED, { status: exists.status });
  }
  return { paymentId, status: "REJECTED" };
}
