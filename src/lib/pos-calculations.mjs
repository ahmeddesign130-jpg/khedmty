/**
 * Pure POS arithmetic and guards.
 *
 * These were inline in the route handlers. They live here so the sale, refund
 * and shift rules can be tested without a database, and so a reviewer can read
 * the money rules in one place.
 *
 * Every function keeps the exact behaviour of the code it replaces in
 * src/app/api/pos/. Error messages are the codes the routes map to Arabic
 * responses, so changing a string here changes what the cashier sees.
 */

/**
 * Sums the cart, applies the invoice discount and the store tax rate.
 * Tax is charged on the discounted subtotal and rounded to the nearest pound.
 */
export function computeSaleTotals({ lines, discount = 0, taxRate = 0 }) {
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  if (discount > subtotal) throw new RangeError("INVALID_DISCOUNT");
  const taxableAmount = subtotal - discount;
  const tax = Math.round((taxableAmount * taxRate) / 100);
  return { subtotal, discount, tax, total: taxableAmount + tax };
}

/**
 * Cash may be over-tendered. Card, wallet and InstaPay must match exactly,
 * because there is no cash change to give back on those methods.
 */
export function assertPaymentCoversTotal({ paid, total, method }) {
  if (paid < total) throw new RangeError("INSUFFICIENT_PAYMENT");
  if (method !== "CASH" && paid !== total) throw new RangeError("NON_CASH_EXACT");
}

/** Change is only ever handed back for cash. */
export function computeChangeAmount({ method, paid, total }) {
  return method === "CASH" ? paid - total : 0;
}

/** Guards a cart line against the stock the product has right now. */
export function assertStockAvailable({ stockQuantity, quantity }) {
  if (stockQuantity < quantity) throw new RangeError("INSUFFICIENT_STOCK");
}

/**
 * Expected drawer contents at shift close: the float, plus cash taken,
 * minus cash paid out of the drawer, minus cash handed back to customers.
 */
export function computeExpectedCash({ openingBalance, cashSales, cashExpenses, cashRefunds = 0 }) {
  return openingBalance + cashSales - cashExpenses - cashRefunds;
}

/** Positive means the drawer holds more than expected, negative means short. */
export function computeCashDifference({ closingBalance, expectedAmount }) {
  return closingBalance - expectedAmount;
}

/** The largest discount a cashier may give, in whole pounds. */
export function cashierDiscountLimit({ subtotal, maxCashierDiscountPercent }) {
  if (!Number.isFinite(maxCashierDiscountPercent) || maxCashierDiscountPercent < 0) return 0;
  const percent = Math.min(100, maxCashierDiscountPercent);
  return Math.floor((subtotal * percent) / 100);
}

/**
 * A cashier may only discount up to the store's configured percentage.
 * Managers and the owner are not capped here, but their discount is still
 * recorded, so an unusual one is visible afterwards either way.
 */
export function assertDiscountAllowed({ role, discount, subtotal, maxCashierDiscountPercent }) {
  if (discount <= 0) return;
  if (role !== "CASHIER") return;
  if (discount > cashierDiscountLimit({ subtotal, maxCashierDiscountPercent })) {
    throw new RangeError("DISCOUNT_LIMIT");
  }
}

/**
 * A void means the sale never happened, so it is only allowed while the shift
 * that took the money is still open. Once that shift has closed the money is
 * already accounted for in a closed drawer and the only honest action is a
 * refund, which records money going back out.
 */
export function assertReversalAllowed({ action, shiftClosed }) {
  if (action === "VOID" && shiftClosed) throw new RangeError("SHIFT_CLOSED");
}

/**
 * What actually goes back to the customer: the amount the sale charged, by the
 * method it was paid with. A sale carries one payment row today; if it ever
 * carries more, the largest decides the method, because that is where most of
 * the money came from.
 */
export function resolveRefundMoney({ total, payments }) {
  if (!payments || payments.length === 0) throw new RangeError("PAYMENT_MISSING");
  const primary = payments.reduce(
    (largest, payment) => (payment.amount > largest.amount ? payment : largest),
    payments[0],
  );
  return { amount: total, method: primary.method };
}

/**
 * Stock movements for a full refund, one step per sale line.
 * Throws PRODUCT_MISSING when a sold product no longer exists, which the
 * refund route reports instead of silently restoring nothing.
 */
export function buildRefundStockPlan({ saleItems, currentStockByProductId }) {
  return saleItems.map((item) => {
    const beforeQty = currentStockByProductId[item.productId];
    if (typeof beforeQty !== "number") throw new RangeError("PRODUCT_MISSING");
    return {
      productId: item.productId,
      quantity: item.quantity,
      beforeQty,
      afterQty: beforeQty + item.quantity,
    };
  });
}

/**
 * Which drawer pays for a cash expense.
 *
 * The person recording it uses their own open shift when they have one. If they
 * do not, the expense belongs to the only other open drawer in the store, which
 * is the common case of a manager recording something during a cashier's shift.
 * With several drawers open there is no safe guess, so it refuses rather than
 * charging the wrong one.
 */
/**
 * Pick the cash drawer a cash movement belongs to.
 * @param {{ actorSessionId?: string | null, otherOpenSessionIds?: string[] }} input
 * @returns {string | null} the session to charge, or null when there is nothing open
 * @throws {RangeError} DRAWER_AMBIGUOUS when more than one drawer is open and none is the actor's
 */
export function chooseDrawerSession({ actorSessionId = null, otherOpenSessionIds = [] }) {
  if (actorSessionId) return actorSessionId;
  if (otherOpenSessionIds.length === 0) return null;
  if (otherOpenSessionIds.length === 1) return otherOpenSessionIds[0];
  throw new RangeError("DRAWER_AMBIGUOUS");
}
