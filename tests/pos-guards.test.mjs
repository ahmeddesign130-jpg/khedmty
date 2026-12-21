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

// This records the behaviour as it stands, not as it should be. A cashier can
// discount a sale to zero today with no approval and no audit entry. The audit
// flags it as a P0; the refund and permission phase changes it, and this test
// should then assert the manager-approval path instead.
test("KNOWN GAP: a full 100 percent discount is currently allowed without approval", () => {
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
