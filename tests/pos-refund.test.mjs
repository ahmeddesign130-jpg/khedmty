import test from "node:test";
import assert from "node:assert/strict";
import { buildRefundStockPlan } from "../src/lib/pos-calculations.mjs";

test("a full refund restores every sold quantity", () => {
  const plan = buildRefundStockPlan({
    saleItems: [
      { productId: "p1", quantity: 2 },
      { productId: "p2", quantity: 5 },
    ],
    currentStockByProductId: { p1: 8, p2: 0 },
  });
  assert.deepEqual(plan, [
    { productId: "p1", quantity: 2, beforeQty: 8, afterQty: 10 },
    { productId: "p2", quantity: 5, beforeQty: 0, afterQty: 5 },
  ]);
});

test("the plan records the stock level before and after each restore", () => {
  const [step] = buildRefundStockPlan({
    saleItems: [{ productId: "p1", quantity: 3 }],
    currentStockByProductId: { p1: 12 },
  });
  assert.equal(step.beforeQty, 12);
  assert.equal(step.afterQty, 15);
  assert.equal(step.afterQty - step.beforeQty, step.quantity);
});

test("a refund on a product that no longer exists is refused", () => {
  assert.throws(
    () => buildRefundStockPlan({
      saleItems: [{ productId: "gone", quantity: 1 }],
      currentStockByProductId: { p1: 4 },
    }),
    /PRODUCT_MISSING/,
  );
});

test("a refund of nothing produces no movements", () => {
  assert.deepEqual(buildRefundStockPlan({ saleItems: [], currentStockByProductId: {} }), []);
});
