/**
 * The per-request guard for every merchant route.
 *
 * The rules live in subscription.mjs. This turns a store into either "go ahead"
 * or a typed refusal the route can map to a response, so a merchant whose
 * subscription ran out is sent to renew instead of getting a 500, and a pending or
 * suspended shop can never reach a merchant screen.
 *
 * It is deliberately not a boolean: the caller needs to know why, and the answer
 * carries the path to renew.
 */

import { STORE_STATUS, storeState } from "./subscription.mjs";

/** Why a merchant was refused. */
export const STORE_REFUSAL = Object.freeze({
  MISSING: "STORE_MISSING",
  PENDING_PAYMENT: "STORE_PENDING_PAYMENT",
  PENDING_REVIEW: "STORE_PENDING_REVIEW",
  EXPIRED: "STORE_EXPIRED",
  SUSPENDED: "STORE_SUSPENDED",
});

const RENEW_PATH = "/merchant/subscription";

/**
 * A refusal a route can catch and turn into a response. It is an Error so it can
 * be thrown, and it carries the status and the body the route should send.
 */
export class StoreAccessError extends Error {
  /**
   * @param {string} code one of STORE_REFUSAL
   * @param {{ renewPath?: string, message?: string }} [options]
   */
  constructor(code, options = {}) {
    super(options.message || code);
    this.name = "StoreAccessError";
    this.code = code;
    this.renewPath = options.renewPath || RENEW_PATH;
    this.httpStatus =
      code === STORE_REFUSAL.MISSING ? 404 : code === STORE_REFUSAL.SUSPENDED ? 403 : 402;
  }

  /** The body to send with httpStatus. */
  toBody() {
    return {
      code: this.code,
      renewPath: this.renewPath,
      message:
        this.code === STORE_REFUSAL.EXPIRED
          ? "انتهى اشتراك المتجر. جدّد الاشتراك لمتابعة العمل."
          : this.code === STORE_REFUSAL.PENDING_PAYMENT
            ? "المتجر لم يُفعّل بعد. أرسل إيصال الدفع ليُراجع."
            : this.code === STORE_REFUSAL.PENDING_REVIEW
              ? "إيصال الدفع قيد المراجعة."
              : this.code === STORE_REFUSAL.SUSPENDED
                ? "المتجر موقوف. تواصل مع الإدارة."
                : "لا يوجد متجر مرتبط بهذا الحساب.",
    };
  }
}

/**
 * Decide whether a merchant may use their dashboard, products and orders now.
 * @param {object|null|undefined} store
 * @param {Date} [now]
 * @returns {{ allowed: boolean, state: object }}
 * @throws {never}
 */
export function merchantAccess(store, now = new Date()) {
  if (!store) {
    return { allowed: false, state: null, refusal: STORE_REFUSAL.MISSING };
  }
  const state = storeState(store, now);
  if (state.merchantBlocked) {
    const refusal =
      state.state === STORE_STATUS.EXPIRED
        ? STORE_REFUSAL.EXPIRED
        : state.state === STORE_STATUS.SUSPENDED
          ? STORE_REFUSAL.SUSPENDED
          : state.state === STORE_STATUS.PENDING_REVIEW
            ? STORE_REFUSAL.PENDING_REVIEW
            : STORE_REFUSAL.PENDING_PAYMENT;
    return { allowed: false, state, refusal };
  }
  return { allowed: true, state, refusal: null };
}

/**
 * The guard itself. Throws a StoreAccessError when the merchant may not operate.
 * @param {object|null|undefined} store
 * @param {Date} [now]
 * @returns {object} the store state, for the route to use
 */
export function requireMerchantAccess(store, now = new Date()) {
  const { allowed, state, refusal } = merchantAccess(store, now);
  if (!allowed) throw new StoreAccessError(refusal);
  return state;
}

/**
 * The same decision for the public side: may this store take an order now.
 * @param {object|null|undefined} store
 * @param {Date} [now]
 */
export function requireStoreOpen(store, now = new Date()) {
  const state = store ? storeState(store, now) : null;
  if (!state || state.visibility !== "OPEN") {
    throw new StoreAccessError(state?.state === STORE_STATUS.SUSPENDED ? STORE_REFUSAL.SUSPENDED : STORE_REFUSAL.EXPIRED);
  }
  return state;
}
