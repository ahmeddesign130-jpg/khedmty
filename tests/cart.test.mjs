import test from "node:test";
import assert from "node:assert/strict";

import { addLine, cartCount, parseCart, priceCart, removeLine, serialiseCart, setQuantity } from "../src/lib/cart.mjs";

/**
 * The cart holds what was picked and nothing that decides money. These tests pin
 * the two behaviours a customer can be hurt by: a price that moved, and an item
 * that stopped being buyable.
 */

const products = [
  { id: "cmxyr50qv0001i907rtf2mr61", name: "لب سوداني", price: 25, unit: "كيس", storeId: "s1", store: { name: "متجر" } },
  { id: "cmxyr50qv0001i907rtf2mr62", name: "شاي", price: 40, unit: "علبة", storeId: "s1", store: { name: "متجر" } },
];

test("a cart round-trips through the cookie", () => {
  const cart = addLine(addLine([], "cmxyr50qv0001i907rtf2mr61", 2, 25, "لب سوداني"), "cmxyr50qv0001i907rtf2mr62", 1, 40, "شاي");
  const parsed = parseCart(serialiseCart(cart));
  assert.equal(parsed.length, 2);
  assert.equal(cartCount(parsed), 3);
  assert.equal(parsed[0].seenPrice, 25);
});

test("an unreadable cookie is an empty cart, not an error", () => {
  assert.deepEqual(parseCart("not-base64-json"), []);
  assert.deepEqual(parseCart(undefined), []);
});

test("quantities set to zero remove the line", () => {
  const cart = addLine([], "cmxyr50qv0001i907rtf2mr61", 1, 25, "x");
  assert.deepEqual(setQuantity(cart, "cmxyr50qv0001i907rtf2mr61", 0), []);
  assert.deepEqual(removeLine(cart, "cmxyr50qv0001i907rtf2mr61"), []);
});

test("the total is computed from the product rows, not from the cart", () => {
  const cart = [{ id: "cmxyr50qv0001i907rtf2mr61", quantity: 2, seenPrice: 1 }];
  const priced = priceCart(cart, products, 10);
  assert.equal(priced.goodsTotal, 50, "the row says 25, so two are 50 whatever the cookie claimed");
  assert.equal(priced.deliveryFee, 10);
  assert.equal(priced.total, 60);
});

test("a price that moved is reported, not applied quietly", () => {
  const cart = [{ id: "cmxyr50qv0001i907rtf2mr61", quantity: 1, seenPrice: 20 }];
  const priced = priceCart(cart, products, 0);
  assert.equal(priced.changed.length, 1);
  assert.deepEqual(priced.changed[0], { productId: "cmxyr50qv0001i907rtf2mr61", name: "لب سوداني", was: 20, now: 25 });
  assert.equal(priced.total, 25);
});

test("an item that stopped being buyable is reported, not silently dropped", () => {
  const cart = [
    { id: "cmxyr50qv0001i907rtf2mr61", quantity: 1, seenPrice: 25 },
    { id: "cmxyr50qv0001i907rtf2mr99", quantity: 1, seenPrice: 30, seenName: "منتج اختفى" },
  ];
  const priced = priceCart(cart, products, 0);
  assert.equal(priced.lines.length, 1);
  assert.equal(priced.dropped.length, 1);
  assert.equal(priced.dropped[0].name, "منتج اختفى");
  assert.equal(priced.goodsTotal, 25);
});

test("a quantity cannot be pushed past the cap or below one", () => {
  const cart = addLine([], "cmxyr50qv0001i907rtf2mr61", 500, 25);
  assert.equal(cart[0].quantity, 99);
  assert.deepEqual(setQuantity(cart, "cmxyr50qv0001i907rtf2mr61", -3), []);
});
