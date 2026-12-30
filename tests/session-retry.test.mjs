import test from "node:test";
import assert from "node:assert/strict";

import { RETRY_DELAYS_MS, SessionUnavailableError, withStoreRetry } from "../src/lib/session-retry.mjs";

/**
 * The session read is the first thing every page does. A transient failure there
 * must not read as "not signed in": it is retried, and then raised as its own
 * error so the page can offer a retry with the session still in place.
 */

test("a read that succeeds on the second attempt returns its value", async () => {
  let attempts = 0;
  const value = await withStoreRetry(
    async () => {
      attempts += 1;
      if (attempts < 2) throw new Error("connection reset");
      return { id: "user-1" };
    },
    { delays: [0, 0], onAttemptFailed: () => {} },
  );

  assert.deepEqual(value, { id: "user-1" });
  assert.equal(attempts, 2);
});

test("a read that never succeeds is raised, not reported as no session", async () => {
  let attempts = 0;
  const cause = new Error("terminating connection due to administrator command");

  await assert.rejects(
    withStoreRetry(
      async () => {
        attempts += 1;
        throw cause;
      },
      { delays: [0, 0], onAttemptFailed: () => {} },
    ),
    (error) => {
      assert.ok(error instanceof SessionUnavailableError, "raised as SessionUnavailableError");
      assert.equal(error.name, "SessionUnavailableError");
      assert.equal(error.message, "SESSION_STORE_UNAVAILABLE");
      assert.equal(error.cause, cause, "the original failure is kept for the log");
      return true;
    },
  );

  assert.equal(attempts, 3, "three attempts: the first plus one per retry delay");
});

test("no retry delays means exactly one attempt", async () => {
  let attempts = 0;
  await assert.rejects(
    withStoreRetry(
      async () => {
        attempts += 1;
        throw new Error("down");
      },
      { delays: [], onAttemptFailed: () => {} },
    ),
    SessionUnavailableError,
  );
  assert.equal(attempts, 1);
});

test("the default delays are short enough for a page render", () => {
  assert.ok(Array.isArray(RETRY_DELAYS_MS));
  const total = RETRY_DELAYS_MS.reduce((sum, ms) => sum + ms, 0);
  assert.ok(total <= 500, `total retry wait ${total}ms stays under half a second`);
});

test("a failing read never resolves to a falsy session", async () => {
  const outcome = await withStoreRetry(
    async () => {
      throw new Error("timeout");
    },
    { delays: [0], onAttemptFailed: () => {} },
  ).then(
    (value) => ({ resolved: true, value }),
    (error) => ({ resolved: false, error }),
  );

  assert.equal(outcome.resolved, false, "it raises rather than returning null");
  assert.ok(outcome.error instanceof SessionUnavailableError);
});
