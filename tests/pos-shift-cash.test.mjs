import test from "node:test";
import assert from "node:assert/strict";
import {
  computeExpectedCash,
  computeCashDifference,
} from "../src/lib/pos-calculations.mjs";

test("expected cash is the float plus cash sales minus cash expenses", () => {
  const expected = computeExpectedCash({ openingBalance: 5000, cashSales: 12000, cashExpenses: 1500 });
  assert.equal(expected, 15500);
});

test("a shift with no activity expects exactly its float", () => {
  assert.equal(computeExpectedCash({ openingBalance: 5000, cashSales: 0, cashExpenses: 0 }), 5000);
});

test("a drawer counted short reports a negative difference", () => {
  const expected = computeExpectedCash({ openingBalance: 5000, cashSales: 1000, cashExpenses: 0 });
  assert.equal(computeCashDifference({ closingBalance: 5900, expectedAmount: expected }), -100);
});

test("a drawer counted over reports a positive difference", () => {
  const expected = computeExpectedCash({ openingBalance: 5000, cashSales: 1000, cashExpenses: 0 });
  assert.equal(computeCashDifference({ closingBalance: 6100, expectedAmount: expected }), 100);
});

test("an exact match reports zero", () => {
  const expected = computeExpectedCash({ openingBalance: 5000, cashSales: 1000, cashExpenses: 250 });
  assert.equal(computeCashDifference({ closingBalance: expected, expectedAmount: expected }), 0);
});
