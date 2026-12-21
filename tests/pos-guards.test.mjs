import test from "node:test";
import assert from "node:assert/strict";
import {
  computeSaleTotals,
  assertPaymentCoversTotal,
  assertStockAvailable,
} from "../src/lib/pos-calculations.mjs";

test("a discount larger than the subtotal is refused", () => {
  assert.throws(
    () => computeSaleTotals({ lines: [{ lineTotal: 1000 }], discount: 1001 }),
    /INVALID_DISCOUNT/,
  );
});

test("a discount equal to the subtotal is accepted", () => {
  const totals = computeSaleTotals({ lines: [{ lineTotal: 1000 }], discount: 1000, taxRate: 14 });
  assert.equal(totals.total, 0);
});

// computeSaleTotals deliberately knows nothing about roles: it answers what the
// bill comes to. Whether a given person is allowed to give that discount is a
// separate rule, assertDiscountAllowed, covered in pos-money-control.test.mjs.
test("totals are role agnostic: a full discount still computes a zero bill", () => {
  const totals = computeSaleTotals({ lines: [{ lineTotal: 5000 }], discount: 5000 });
  assert.equal(totals.total, 0);
});

test("underpayment is refused", () => {
  assert.throws(
    () => assertPaymentCoversTotal({ paid: 99, total: 100, method: "CASH" }),
    /INSUFFICIENT_PAYMENT/,
  );
});

test("cash may be over-tendered", () => {
  assert.doesNotThrow(() => assertPaymentCoversTotal({ paid: 150, total: 100, method: "CASH" }));
});

test("card and wallet must match the total exactly", () => {
  assert.doesNotThrow(() => assertPaymentCoversTotal({ paid: 100, total: 100, method: "CARD" }));
  assert.throws(
    () => assertPaymentCoversTotal({ paid: 150, total: 100, method: "CARD" }),
    /NON_CASH_EXACT/,
  );
  assert.throws(
    () => assertPaymentCoversTotal({ paid: 150, total: 100, method: "INSTAPAY" }),
    /NON_CASH_EXACT/,
  );
});

test("stock below the requested quantity is refused", () => {
  assert.throws(() => assertStockAvailable({ stockQuantity: 2, quantity: 3 }), /INSUFFICIENT_STOCK/);
});

test("stock exactly at the requested quantity is allowed", () => {
  assert.doesNotThrow(() => assertStockAvailable({ stockQuantity: 3, quantity: 3 }));
});

test("an empty stock line is refused for any quantity", () => {
  assert.throws(() => assertStockAvailable({ stockQuantity: 0, quantity: 1 }), /INSUFFICIENT_STOCK/);
});
