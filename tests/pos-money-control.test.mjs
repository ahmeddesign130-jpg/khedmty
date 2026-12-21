import test from "node:test";
import assert from "node:assert/strict";
import {
  assertDiscountAllowed,
  assertReversalAllowed,
  cashierDiscountLimit,
  computeCashDifference,
  computeExpectedCash,
  resolveRefundMoney,
} from "../src/lib/pos-calculations.mjs";
import { buildAuditRecord } from "../src/lib/pos-audit.mjs";

// ---- discount cap ----

test("the cashier limit is a percentage of the subtotal, rounded down", () => {
  assert.equal(cashierDiscountLimit({ subtotal: 1000, maxCashierDiscountPercent: 10 }), 100);
  assert.equal(cashierDiscountLimit({ subtotal: 999, maxCashierDiscountPercent: 10 }), 99);
  assert.equal(cashierDiscountLimit({ subtotal: 500, maxCashierDiscountPercent: 0 }), 0);
});

test("a limit above 100 is treated as 100, so the cap can never exceed the bill", () => {
  assert.equal(cashierDiscountLimit({ subtotal: 400, maxCashierDiscountPercent: 250 }), 400);
});

test("a cashier may discount up to the cap", () => {
  assert.doesNotThrow(() =>
    assertDiscountAllowed({ role: "CASHIER", discount: 100, subtotal: 1000, maxCashierDiscountPercent: 10 }),
  );
});

test("a cashier may not discount past the cap", () => {
  assert.throws(
    () => assertDiscountAllowed({ role: "CASHIER", discount: 101, subtotal: 1000, maxCashierDiscountPercent: 10 }),
    /DISCOUNT_LIMIT/,
  );
});

test("a cashier cannot zero out a sale once the cap is set", () => {
  assert.throws(
    () => assertDiscountAllowed({ role: "CASHIER", discount: 5000, subtotal: 5000, maxCashierDiscountPercent: 10 }),
    /DISCOUNT_LIMIT/,
  );
});

test("a zero discount is always allowed, including when the cap is zero", () => {
  assert.doesNotThrow(() =>
    assertDiscountAllowed({ role: "CASHIER", discount: 0, subtotal: 1000, maxCashierDiscountPercent: 0 }),
  );
});

test("a manager and the owner are not capped", () => {
  for (const role of ["STORE_MANAGER", "SUPER_ADMIN"]) {
    assert.doesNotThrow(() =>
      assertDiscountAllowed({ role, discount: 5000, subtotal: 5000, maxCashierDiscountPercent: 10 }),
    );
  }
});

// ---- void versus refund ----

test("a sale from a closed shift cannot be voided", () => {
  assert.throws(() => assertReversalAllowed({ action: "VOID", shiftClosed: true }), /SHIFT_CLOSED/);
});

test("a sale from an open shift can be voided", () => {
  assert.doesNotThrow(() => assertReversalAllowed({ action: "VOID", shiftClosed: false }));
});

test("a refund is allowed whatever the shift state", () => {
  assert.doesNotThrow(() => assertReversalAllowed({ action: "REFUND", shiftClosed: true }));
  assert.doesNotThrow(() => assertReversalAllowed({ action: "REFUND", shiftClosed: false }));
});

// ---- what goes back to the customer ----

test("the refund is the amount the sale charged, by the method it was paid with", () => {
  assert.deepEqual(
    resolveRefundMoney({ total: 380, payments: [{ amount: 380, method: "CASH" }] }),
    { amount: 380, method: "CASH" },
  );
});

test("over-tendered cash still refunds the sale total, not the cash handed over", () => {
  assert.deepEqual(
    resolveRefundMoney({ total: 380, payments: [{ amount: 500, method: "CASH" }] }),
    { amount: 380, method: "CASH" },
  );
});

test("a sale with no payment row cannot be refunded blind", () => {
  assert.throws(() => resolveRefundMoney({ total: 100, payments: [] }), /PAYMENT_MISSING/);
});

// ---- drawer arithmetic with refunds ----

test("a cash refund comes out of the drawer", () => {
  const expected = computeExpectedCash({
    openingBalance: 5000,
    cashSales: 12000,
    cashExpenses: 1500,
    cashRefunds: 800,
  });
  assert.equal(expected, 14700);
});

test("a refund and the sale it reverses cancel out inside one shift", () => {
  const expected = computeExpectedCash({
    openingBalance: 5000,
    cashSales: 1000,
    cashExpenses: 0,
    cashRefunds: 1000,
  });
  assert.equal(expected, 5000);
  assert.equal(computeCashDifference({ closingBalance: 5000, expectedAmount: expected }), 0);
});

test("omitting refunds keeps the old arithmetic, so nothing changes for a shift without one", () => {
  assert.equal(computeExpectedCash({ openingBalance: 5000, cashSales: 1000, cashExpenses: 250 }), 5750);
});

// ---- audit rows ----

test("an audit row carries the actor, the action and a serialised payload", () => {
  const record = buildAuditRecord({
    action: "POS_SALE_REFUNDED",
    actorId: "user_1",
    targetType: "SALE",
    targetId: "sale_1",
    details: { amount: 250, reason: "بضاعة تالفة" },
  });
  assert.equal(record.action, "POS_SALE_REFUNDED");
  assert.equal(record.actorId, "user_1");
  assert.equal(record.targetType, "SALE");
  assert.equal(record.targetId, "sale_1");
  assert.deepEqual(JSON.parse(record.details), { amount: 250, reason: "بضاعة تالفة" });
});

test("an audit row without an actor or a target is refused, so nothing is written anonymously", () => {
  assert.throws(() => buildAuditRecord({ action: "X", actorId: "", targetType: "SALE", targetId: "s" }), /AUDIT_ACTOR_REQUIRED/);
  assert.throws(() => buildAuditRecord({ action: "X", actorId: "u", targetType: "SALE", targetId: "" }), /AUDIT_TARGET_REQUIRED/);
  assert.throws(() => buildAuditRecord({ action: "", actorId: "u", targetType: "SALE", targetId: "s" }), /AUDIT_ACTION_REQUIRED/);
});

test("an unknown target type is refused rather than silently stored", () => {
  assert.throws(
    () => buildAuditRecord({ action: "X", actorId: "u", targetType: "SOMETHING", targetId: "s" }),
    /AUDIT_TARGET_TYPE_INVALID/,
  );
});

test("a row with no details stores null rather than the string undefined", () => {
  const record = buildAuditRecord({ action: "X", actorId: "u", targetType: "SALE", targetId: "s" });
  assert.equal(record.details, null);
});
