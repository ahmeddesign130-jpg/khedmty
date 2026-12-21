import assert from "node:assert/strict";
import test from "node:test";

import { sameOrigin, mutationBudgetKey } from "../src/lib/request-guard.mjs";

test("a request from this host passes", () => {
  assert.equal(sameOrigin("https://khedmty-swart.vercel.app", "khedmty-swart.vercel.app"), true);
});

test("a request from another origin fails", () => {
  assert.equal(sameOrigin("https://evil.example", "khedmty-swart.vercel.app"), false);
});

test("a missing origin or host fails closed", () => {
  assert.equal(sameOrigin(undefined, "khedmty-swart.vercel.app"), false);
  assert.equal(sameOrigin("https://khedmty-swart.vercel.app", undefined), false);
  assert.equal(sameOrigin("not a url", "khedmty-swart.vercel.app"), false);
});

test("the mutation budget is per actor and per action", () => {
  assert.notEqual(mutationBudgetKey("u1", "STORE_PAYMENT"), mutationBudgetKey("u2", "STORE_PAYMENT"));
  assert.notEqual(mutationBudgetKey("u1", "STORE_PAYMENT"), mutationBudgetKey("u1", "ROLE_CHANGE"));
});
