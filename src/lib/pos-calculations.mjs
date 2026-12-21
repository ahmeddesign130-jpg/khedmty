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
 * minus cash paid out of the drawer.
 */
export function computeExpectedCash({ openingBalance, cashSales, cashExpenses }) {
  return openingBalance + cashSales - cashExpenses;
}

/** Positive means the drawer holds more than expected, negative means short. */
export function computeCashDifference({ closingBalance, expectedAmount }) {
  return closingBalance - expectedAmount;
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
