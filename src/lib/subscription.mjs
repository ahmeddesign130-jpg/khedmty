/**
 * Subscription rules for a merchant store.
 *
 * These are the rules, in one place, so the server, the screens and the tests all
 * agree on them:
 *
 *  - A store is open for business only while it is ACTIVE and its subscription has
 *    not run out. Nothing else makes it open: an admin approving a receipt is the
 *    only thing that activates a store.
 *  - When a subscription runs out nothing is deleted. The shop page stays up with a
 *    temporarily-unavailable notice, the products drop out of the marketplace, and
 *    the merchant is locked to the renewal screen.
 *  - Approving a payment while the store is still active extends the subscription
 *    from its current expiry, so a merchant who renews early does not lose the time
 *    they already paid for.
 *  - Months are calendar months in Cairo, so a subscription approved on 31 January
 *    for one month ends on the last day of February.
 *
 * The functions here are pure: they take the store and the clock and return a
 * decision. The route handlers apply it; nothing is decided in the UI.
 */

const CAIRO_TIME_ZONE = "Africa/Cairo";

/** The statuses a store can be in, mirroring the Prisma enum. */
export const STORE_STATUS = Object.freeze({
  PENDING_PAYMENT: "PENDING_PAYMENT",
  PENDING_REVIEW: "PENDING_REVIEW",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  EXPIRED: "EXPIRED",
});

/** How the customer-facing side treats a store. */
export const VISIBILITY = Object.freeze({
  /** Shop page up, products listed, orders accepted. */
  OPEN: "OPEN",
  /** Shop page up with a notice, products hidden, no orders. */
  UNAVAILABLE: "UNAVAILABLE",
  /** No shop page at all: never activated, or suspended for a reason. */
  HIDDEN: "HIDDEN",
});

// One formatter for the process: building an Intl formatter per call is slow
// under load, and this one is only ever used to read calendar fields.
const CAIRO_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: CAIRO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** The parts of a Cairo date this module needs. */
function cairoParts(date) {
  const parts = CAIRO_PARTS.formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  };
}

/** How far Cairo is from UTC at this instant, in milliseconds. */
function cairoOffsetMs(date) {
  const p = cairoParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Add calendar months to an instant, keeping the same wall-clock time in Cairo.
 * 31 January plus one month is the last day of February, not 3 March.
 * @param {Date} date
 * @param {number} months
 * @returns {Date}
 */
export function addCairoMonths(date, months) {
  const p = cairoParts(date);
  const targetMonthIndex = p.month - 1 + months;
  const targetYear = p.year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(p.day, lastDay);
  const naive = Date.UTC(targetYear, targetMonth, day, p.hour, p.minute, p.second);
  // First guess with the offset in force at the original instant, then correct
  // once in case the target date sits on the other side of a DST change.
  let result = new Date(naive - cairoOffsetMs(date));
  result = new Date(naive - cairoOffsetMs(result));
  return result;
}

/**
 * When a payment approved at `approvedAt` for `months` runs to.
 *
 * Renewing while the store is still active extends from the current expiry, so
 * early renewals are not a donation. Everything else starts from the approval.
 * @param {{ approvedAt: Date, months: number, currentExpiry?: Date | null }} input
 * @returns {Date}
 */
export function subscriptionEnd({ approvedAt, months, currentExpiry = null }) {
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError("SUBSCRIPTION_MONTHS_INVALID");
  }
  const base = currentExpiry && currentExpiry.getTime() > approvedAt.getTime() ? currentExpiry : approvedAt;
  return addCairoMonths(base, months);
}

/**
 * What state a store is in at this instant.
 * @param {{ status: string, subscriptionExpiresAt?: Date | string | null, activatedAt?: Date | string | null }} store
 * @param {Date} [now]
 * @returns {{ state: string, visibility: string, merchantBlocked: boolean, expired: boolean, daysLeft: number | null }}
 */
export function storeState(store, now = new Date()) {
  const status = String(store?.status || "");
  const expiresAt = store?.subscriptionExpiresAt ? new Date(store.subscriptionExpiresAt) : null;
  // A missing expiry is not "paid forever": an ACTIVE store with no date is
  // treated as expired, so a half-written activation can never open a shop.
  const expired = !expiresAt || expiresAt.getTime() <= now.getTime();
  const daysLeft = expiresAt ? Math.ceil((expiresAt.getTime() - now.getTime()) / 86400000) : null;

  if (status === STORE_STATUS.SUSPENDED) {
    return { state: STORE_STATUS.SUSPENDED, visibility: VISIBILITY.HIDDEN, merchantBlocked: true, expired, daysLeft };
  }

  if (status === STORE_STATUS.ACTIVE) {
    if (expired) {
      // The shop page stays up with a notice; the products go; the merchant is
      // sent to renew. Nothing is deleted.
      return { state: STORE_STATUS.EXPIRED, visibility: VISIBILITY.UNAVAILABLE, merchantBlocked: true, expired: true, daysLeft: expiresAt ? 0 : null };
    }
    return { state: STORE_STATUS.ACTIVE, visibility: VISIBILITY.OPEN, merchantBlocked: false, expired: false, daysLeft };
  }

  if (status === STORE_STATUS.PENDING_REVIEW) {
    return { state: status, visibility: VISIBILITY.HIDDEN, merchantBlocked: true, expired, daysLeft };
  }

  // PENDING_PAYMENT, EXPIRED, or anything unrecognised: not open for business.
  return { state: status || STORE_STATUS.PENDING_PAYMENT, visibility: VISIBILITY.HIDDEN, merchantBlocked: true, expired, daysLeft };
}

/** Whether the marketplace lists this store's products. */
export function isListed(store, now = new Date()) {
  return storeState(store, now).visibility === VISIBILITY.OPEN;
}

/** Whether the shop page can be shown at all, with or without products. */
export function hasShopPage(store, now = new Date()) {
  return storeState(store, now).visibility !== VISIBILITY.HIDDEN;
}

/** Whether the merchant may use the dashboard, products and orders. */
export function merchantMayOperate(store, now = new Date()) {
  return !storeState(store, now).merchantBlocked;
}

/** Whether an order may be placed with this store. */
export function storeAcceptsOrders(store, now = new Date()) {
  return storeState(store, now).visibility === VISIBILITY.OPEN;
}

/**
 * What an admin approval does to a store. Returns the fields to write, so the
 * route does not re-derive the rules.
 * @param {{ approvedAt: Date, months: number, currentExpiry?: Date | null }} input
 * @returns {{ status: string, subscriptionExpiresAt: Date, activatedAt: Date }}
 */
export function approvalResult({ approvedAt, months, currentExpiry = null }) {
  return {
    status: STORE_STATUS.ACTIVE,
    subscriptionExpiresAt: subscriptionEnd({ approvedAt, months, currentExpiry }),
    activatedAt: approvedAt,
  };
}

/**
 * The state to store when a subscription has run out, for a nightly sweep. It is
 * only a label: the rules above already treat an active store with a past expiry
 * as expired, so nothing depends on the sweep running on time.
 * @param {Date} now
 * @returns {{ status: string }}
 */
export function expiryResult(now = new Date()) {
  return { status: STORE_STATUS.EXPIRED };
}
