// The subscription rules, tested before any screen depends on them.
//
// The money question is simple: a merchant paid for a month or a year, and the
// server must know exactly when that ends, what happens at the boundary, and what
// an early renewal does to the time already paid for.

import assert from "node:assert/strict";
import test from "node:test";

import {
  STORE_STATUS,
  VISIBILITY,
  addCairoMonths,
  approvalResult,
  hasShopPage,
  isListed,
  merchantMayOperate,
  storeAcceptsOrders,
  storeState,
  subscriptionEnd,
} from "../src/lib/subscription.mjs";

const at = (iso) => new Date(iso);

test("one month from the approval, in Cairo calendar months", () => {
  const approved = at("2026-12-21T10:00:00+02:00");
  const end = subscriptionEnd({ approvedAt: approved, months: 1 });
  assert.equal(end.toISOString(), at("2027-01-21T08:00:00Z").toISOString());
});

test("a year is twelve calendar months, not 365 days", () => {
  const approved = at("2026-12-21T10:00:00+02:00");
  const end = subscriptionEnd({ approvedAt: approved, months: 12 });
  assert.equal(end.toISOString(), at("2027-12-21T08:00:00Z").toISOString());
});

test("31 January plus a month is the end of February", () => {
  const approved = at("2027-01-31T12:00:00+02:00");
  const end = subscriptionEnd({ approvedAt: approved, months: 1 });
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(end);
  assert.equal(parts, "2027-02-28");
});

test("a leap February keeps its 29th", () => {
  const approved = at("2028-01-31T12:00:00+02:00");
  const end = addCairoMonths(approved, 1);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(end);
  assert.equal(parts, "2028-02-29");
});

test("renewing early extends the paid time instead of throwing it away", () => {
  const approved = at("2026-12-21T10:00:00+02:00");
  const currentExpiry = at("2027-03-01T10:00:00+02:00");
  const end = subscriptionEnd({ approvedAt: approved, months: 1, currentExpiry });
  assert.equal(end.toISOString(), at("2027-04-01T08:00:00Z").toISOString());
});

test("renewing after expiry starts from the approval, not the old expiry", () => {
  const approved = at("2027-05-10T09:00:00+02:00");
  const currentExpiry = at("2027-03-01T10:00:00+02:00");
  const end = subscriptionEnd({ approvedAt: approved, months: 1, currentExpiry });
  assert.equal(end.toISOString(), at("2027-06-10T07:00:00Z").toISOString());
});

test("months must be a positive whole number", () => {
  assert.throws(() => subscriptionEnd({ approvedAt: at("2026-12-21T10:00:00Z"), months: 0 }), RangeError);
  assert.throws(() => subscriptionEnd({ approvedAt: at("2026-12-21T10:00:00Z"), months: 1.5 }), RangeError);
});

test("an active store with time left is open for business", () => {
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2027-01-21T08:00:00Z") };
  const now = at("2026-12-21T10:00:00Z");
  const state = storeState(store, now);
  assert.equal(state.state, STORE_STATUS.ACTIVE);
  assert.equal(state.visibility, VISIBILITY.OPEN);
  assert.equal(state.merchantBlocked, false);
  assert.equal(isListed(store, now), true);
  assert.equal(storeAcceptsOrders(store, now), true);
});

test("the moment it runs out, the shop page stays up but products go", () => {
  const expiry = at("2027-01-21T08:00:00Z");
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: expiry };
  for (const now of [expiry, new Date(expiry.getTime() + 1)]) {
    const state = storeState(store, now);
    assert.equal(state.state, STORE_STATUS.EXPIRED, "the boundary instant counts as expired");
    assert.equal(state.visibility, VISIBILITY.UNAVAILABLE);
    assert.equal(state.merchantBlocked, true, "the merchant is sent to renew");
    assert.equal(isListed(store, now), false, "products drop out of the marketplace");
    assert.equal(storeAcceptsOrders(store, now), false, "no new orders");
    assert.equal(hasShopPage(store, now), true, "the shop page stays up with a notice");
  }
});

test("one second before expiry it is still open", () => {
  const expiry = at("2027-01-21T08:00:00Z");
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: expiry };
  const now = new Date(expiry.getTime() - 1000);
  assert.equal(storeState(store, now).visibility, VISIBILITY.OPEN);
  assert.equal(storeState(store, now).daysLeft, 1);
});

test("a store that never activated has no shop page", () => {
  const store = { status: STORE_STATUS.PENDING_PAYMENT, subscriptionExpiresAt: null };
  const state = storeState(store, at("2026-12-21T10:00:00Z"));
  assert.equal(state.visibility, VISIBILITY.HIDDEN);
  assert.equal(hasShopPage(store, at("2026-12-21T10:00:00Z")), false);
});

test("a receipt waiting for review does not open the shop", () => {
  const store = { status: STORE_STATUS.PENDING_REVIEW, subscriptionExpiresAt: null };
  assert.equal(merchantMayOperate(store, at("2026-12-21T10:00:00Z")), false);
  assert.equal(hasShopPage(store, at("2026-12-21T10:00:00Z")), false);
});

test("a suspended store is hidden even with time left on the clock", () => {
  const store = { status: STORE_STATUS.SUSPENDED, subscriptionExpiresAt: at("2027-06-01T00:00:00Z") };
  const state = storeState(store, at("2026-12-21T10:00:00Z"));
  assert.equal(state.visibility, VISIBILITY.HIDDEN);
  assert.equal(state.merchantBlocked, true);
});

test("an active store with no expiry date is treated as expired, not as paid forever", () => {
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: null };
  const now = at("2026-12-21T10:00:00Z");
  const state = storeState(store, now);
  assert.equal(state.state, STORE_STATUS.EXPIRED);
  assert.equal(state.visibility, VISIBILITY.UNAVAILABLE);
  assert.equal(state.daysLeft, null);
});

test("approval activates the store and sets its expiry from the plan", () => {
  const approvedAt = at("2026-12-21T10:00:00+02:00");
  const result = approvalResult({ approvedAt, months: 12 });
  assert.equal(result.status, STORE_STATUS.ACTIVE);
  assert.equal(result.activatedAt.toISOString(), approvedAt.toISOString());
  assert.equal(result.subscriptionExpiresAt.toISOString(), at("2027-12-21T08:00:00Z").toISOString());
});

test("approval on an active store keeps the paid time", () => {
  const approvedAt = at("2027-01-10T10:00:00+02:00");
  const currentExpiry = at("2027-02-01T10:00:00+02:00");
  const result = approvalResult({ approvedAt, months: 1, currentExpiry });
  assert.equal(result.subscriptionExpiresAt.toISOString(), at("2027-03-01T08:00:00Z").toISOString());
});
