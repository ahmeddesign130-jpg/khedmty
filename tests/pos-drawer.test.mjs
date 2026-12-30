import test from "node:test";
import assert from "node:assert/strict";
import { chooseDrawerSession } from "../src/lib/pos-calculations.mjs";

test("the person recording a cash expense uses their own open drawer", () => {
  assert.equal(
    chooseDrawerSession({ actorSessionId: "mine", otherOpenSessionIds: ["theirs"] }),
    "mine",
  );
});

test("a manager with no shift charges the only other open drawer", () => {
  assert.equal(
    chooseDrawerSession({ actorSessionId: null, otherOpenSessionIds: ["cashier"] }),
    "cashier",
  );
});

test("no open drawer anywhere means the expense cannot be cash", () => {
  assert.equal(chooseDrawerSession({ actorSessionId: null, otherOpenSessionIds: [] }), null);
});

test("several open drawers refuse rather than charge the wrong one", () => {
  assert.throws(
    () => chooseDrawerSession({ actorSessionId: null, otherOpenSessionIds: ["a", "b"] }),
    /DRAWER_AMBIGUOUS/,
  );
});

test("having your own drawer wins even when others are open", () => {
  assert.equal(
    chooseDrawerSession({ actorSessionId: "mine", otherOpenSessionIds: ["a", "b"] }),
    "mine",
  );
});
