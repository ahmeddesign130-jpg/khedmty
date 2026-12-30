import test from "node:test";
import assert from "node:assert/strict";
import {
  computeSaleTotals,
  computeChangeAmount,
} from "../src/lib/pos-calculations.mjs";

const line = (lineTotal) => ({ lineTotal });

test("sums the cart into a subtotal with no discount and no tax", () => {
  const totals = computeSaleTotals({ lines: [line(2500), line(750)] });
  assert.deepEqual(totals, { subtotal: 3250, discount: 0, tax: 0, total: 3250 });
});

test("charges tax on the discounted subtotal, not the full subtotal", () => {
  const totals = computeSaleTotals({ lines: [line(10000)], discount: 2000, taxRate: 14 });
  assert.equal(totals.subtotal, 10000);
  assert.equal(totals.tax, 1120);
  assert.equal(totals.total, 9120);
});

test("rounds tax to the nearest whole pound", () => {
  // 999 * 14% = 139.86, so 140
  assert.equal(computeSaleTotals({ lines: [line(999)], taxRate: 14 }).tax, 140);
  // 998 * 14% = 139.72, so 140
  assert.equal(computeSaleTotals({ lines: [line(998)], taxRate: 14 }).tax, 140);
  // 995 * 14% = 139.30, so 139
  assert.equal(computeSaleTotals({ lines: [line(995)], taxRate: 14 }).tax, 139);
});

test("a zero tax rate leaves the total at subtotal minus discount", () => {
  const totals = computeSaleTotals({ lines: [line(1500)], discount: 500, taxRate: 0 });
  assert.equal(totals.tax, 0);
  assert.equal(totals.total, 1000);
});

test("an empty cart totals zero", () => {
  assert.deepEqual(computeSaleTotals({ lines: [] }), { subtotal: 0, discount: 0, tax: 0, total: 0 });
});

test("cash change is the overpayment, and only for cash", () => {
  assert.equal(computeChangeAmount({ method: "CASH", paid: 500, total: 380 }), 120);
  assert.equal(computeChangeAmount({ method: "CARD", paid: 380, total: 380 }), 0);
});
