import assert from "node:assert/strict";
import test from "node:test";

import { rateLimit, resetRateLimit } from "../src/lib/rate-limit.mjs";

test("allows up to the limit, then refuses", () => {
  const key = "test-allow";
  resetRateLimit(key);
  for (let i = 0; i < 3; i += 1) {
    assert.equal(rateLimit(key, { limit: 3, windowMs: 1000, now: 0 }).allowed, true);
  }
  const blocked = rateLimit(key, { limit: 3, windowMs: 1000, now: 0 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterMs, 1000);
});

test("the window resets after it passes", () => {
  const key = "test-reset";
  resetRateLimit(key);
  assert.equal(rateLimit(key, { limit: 1, windowMs: 1000, now: 0 }).allowed, true);
  assert.equal(rateLimit(key, { limit: 1, windowMs: 1000, now: 500 }).allowed, false);
  assert.equal(rateLimit(key, { limit: 1, windowMs: 1000, now: 1001 }).allowed, true);
});

test("separate keys do not share a window", () => {
  resetRateLimit("a");
  resetRateLimit("b");
  assert.equal(rateLimit("a", { limit: 1, windowMs: 1000, now: 0 }).allowed, true);
  assert.equal(rateLimit("b", { limit: 1, windowMs: 1000, now: 0 }).allowed, true);
});
