// The per-request guard, tested before any merchant route uses it.
//
// What matters here is that a merchant is never let in on the wrong footing, and
// that the refusal is a shape a route can act on: a status, a code and the path to
// renew, not a bare 500.

import assert from "node:assert/strict";
import test from "node:test";

import { STORE_STATUS } from "../src/lib/subscription.mjs";
import {
  STORE_REFUSAL,
  StoreAccessError,
  merchantAccess,
  requireMerchantAccess,
  requireStoreOpen,
} from "../src/lib/store-guard.mjs";

const at = (iso) => new Date(iso);
const NOW = at("2026-12-21T10:00:00Z");

test("an active, unexpired store is let through", () => {
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2027-01-21T08:00:00Z") };
  const state = requireMerchantAccess(store, NOW);
  assert.equal(state.visibility, "OPEN");
});

test("an expired store is refused with a payment-required answer and a renew path", () => {
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2026-11-01T00:00:00Z") };
  assert.throws(
    () => requireMerchantAccess(store, NOW),
    (error) => {
      assert.ok(error instanceof StoreAccessError, "a typed error, not a bare Error");
      assert.equal(error.code, STORE_REFUSAL.EXPIRED);
      assert.equal(error.httpStatus, 402);
      assert.equal(error.renewPath, "/merchant/subscription");
      const body = error.toBody();
      assert.equal(body.code, STORE_REFUSAL.EXPIRED);
      assert.equal(body.renewPath, "/merchant/subscription");
      assert.ok(body.message.length > 10, "the merchant is told what to do");
      return true;
    },
  );
});

test("a shop that has not paid is refused, and told to send a receipt", () => {
  const store = { status: STORE_STATUS.PENDING_PAYMENT, subscriptionExpiresAt: null };
  assert.throws(
    () => requireMerchantAccess(store, NOW),
    (error) => error.code === STORE_REFUSAL.PENDING_PAYMENT && error.httpStatus === 402,
  );
});

test("a receipt under review is refused without asking for another one", () => {
  const store = { status: STORE_STATUS.PENDING_REVIEW, subscriptionExpiresAt: null };
  assert.throws(
    () => requireMerchantAccess(store, NOW),
    (error) => error.code === STORE_REFUSAL.PENDING_REVIEW && /المراجعة/.test(error.toBody().message),
  );
});

test("a suspended shop is refused with a forbidden status, even with paid time left", () => {
  const store = { status: STORE_STATUS.SUSPENDED, subscriptionExpiresAt: at("2027-06-01T00:00:00Z") };
  assert.throws(
    () => requireMerchantAccess(store, NOW),
    (error) => error.code === STORE_REFUSAL.SUSPENDED && error.httpStatus === 403,
  );
});

test("an account with no store is a not-found, not a payment problem", () => {
  assert.throws(
    () => requireMerchantAccess(null, NOW),
    (error) => error.code === STORE_REFUSAL.MISSING && error.httpStatus === 404,
  );
});

test("an active store with no expiry date is refused, not trusted", () => {
  const store = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: null };
  assert.throws(
    () => requireMerchantAccess(store, NOW),
    (error) => error.code === STORE_REFUSAL.EXPIRED,
  );
});

test("merchantAccess answers without throwing, for screens that ask", () => {
  const expired = merchantAccess({ status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2026-01-01T00:00:00Z") }, NOW);
  assert.equal(expired.allowed, false);
  assert.equal(expired.refusal, STORE_REFUSAL.EXPIRED);
  assert.equal(expired.state.state, STORE_STATUS.EXPIRED);

  const open = merchantAccess({ status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2027-01-01T00:00:00Z") }, NOW);
  assert.equal(open.allowed, true);
  assert.equal(open.refusal, null);
});

test("the public side cannot order from a shop whose subscription ran out", () => {
  const expired = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2026-11-01T00:00:00Z") };
  assert.throws(() => requireStoreOpen(expired, NOW), (error) => error.code === STORE_REFUSAL.EXPIRED);

  const open = { status: STORE_STATUS.ACTIVE, subscriptionExpiresAt: at("2027-01-01T00:00:00Z") };
  assert.equal(requireStoreOpen(open, NOW).visibility, "OPEN");
});
