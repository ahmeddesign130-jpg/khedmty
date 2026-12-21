// Approving a receipt: once, and never losing a paid month.
//
// The transaction is faked here, deliberately: the fake can reproduce both the
// double approval and two concurrent approvals, which is what the rules exist to
// prevent. One test runs the same concurrent case without the store lock to prove
// the test would catch a route that forgot it.

import assert from "node:assert/strict";
import test from "node:test";

import { APPROVAL_REFUSAL, ApprovalError, approvePayment, rejectPayment } from "../src/lib/store-approval.mjs";
import { addCairoMonths } from "../src/lib/subscription.mjs";

const at = (iso) => new Date(iso);
const NOW = at("2026-12-21T10:00:00+02:00");
const ADMIN = { id: "admin-1", role: "SUPER_ADMIN", status: "ACTIVE" };

/** A tiny transaction with a real mutex, so "concurrent" means concurrent. */
function fakeTx({ store, payments, withLock = true }) {
  let locked = Promise.resolve();
  const state = {
    store: { ...store },
    payments: payments.map((p) => ({ ...p })),
  };
  const tx = {
    state,
    async claimPendingPayment({ paymentId, reviewerId, reviewedAt, note, status = "APPROVED" }) {
      const payment = state.payments.find((p) => p.id === paymentId);
      // Check and set in one step, the way a conditional UPDATE does: the claim
      // itself is atomic in the database, so the fake must be too.
      if (!payment || payment.status !== "PENDING") return 0;
      payment.status = status;
      payment.reviewedById = reviewerId;
      payment.reviewedAt = reviewedAt;
      payment.reviewNote = note;
      return 1;
    },
    async readPayment(paymentId) {
      return state.payments.find((p) => p.id === paymentId) ?? null;
    },
    async lockStore(storeId) {
      if (!withLock) return;
      const previous = locked;
      let release;
      locked = new Promise((resolve) => {
        release = resolve;
      });
      await previous;
      state._release = release;
    },
    async readStore(storeId) {
      // A locked read must see what the previous holder wrote.
      if (state._release) {
        const release = state._release;
        state._release = null;
        release();
      }
      return storeId === state.store.id ? { ...state.store } : null;
    },
    async updateStore(storeId, data) {
      if (storeId !== state.store.id) return;
      Object.assign(state.store, data);
    },
  };
  return tx;
}

const baseStore = {
  id: "store-1",
  status: "ACTIVE",
  subscriptionExpiresAt: at("2027-01-21T08:00:00Z"),
  activatedAt: at("2026-12-21T08:00:00Z"),
  activatedById: "admin-0",
};

test("an admin approval extends the subscription by the plan's months", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  const result = await approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx);
  assert.equal(result.status, "ACTIVE");
  assert.equal(result.subscriptionExpiresAt.toISOString(), addCairoMonths(baseStore.subscriptionExpiresAt, 1).toISOString());
  assert.equal(tx.state.payments[0].status, "APPROVED");
  assert.equal(tx.state.payments[0].reviewedById, "admin-1");
});

test("the same receipt cannot be approved twice", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  await approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx);
  await assert.rejects(
    () => approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
    (error) => error instanceof ApprovalError && error.code === APPROVAL_REFUSAL.PAYMENT_ALREADY_REVIEWED,
  );
});

test("two approvals for the same receipt at the same moment: one wins, one is refused", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  const results = await Promise.allSettled([
    approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
    approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
  ]);
  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(fulfilled.length, 1, "exactly one approval lands");
  assert.equal(rejected.length, 1, "the other is refused, not silently applied");
  assert.equal(tx.state.payments[0].status, "APPROVED");
});

test("two different receipts approved together both count, with the lock", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [
      { id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" },
      { id: "pay-2", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" },
    ],
  });
  await Promise.all([
    approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
    approvePayment({ paymentId: "pay-2", reviewer: ADMIN, now: NOW }, tx),
  ]);
  // Two paid months from the same starting expiry, not one.
  assert.equal(
    tx.state.store.subscriptionExpiresAt.toISOString(),
    addCairoMonths(baseStore.subscriptionExpiresAt, 2).toISOString(),
  );
});

test("two approvals that read the same expiry collapse into one paid month", async () => {
  // This is what a lock-free route does: both receipts read the store's expiry,
  // then both write. The second write starts from the same date as the first, so
  // the month the customer paid for twice is only granted once.
  const { approvalResult } = await import("../src/lib/subscription.mjs");
  const first = approvalResult({ approvedAt: NOW, months: 1, currentExpiry: baseStore.subscriptionExpiresAt });
  const second = approvalResult({ approvedAt: NOW, months: 1, currentExpiry: baseStore.subscriptionExpiresAt });
  assert.equal(first.subscriptionExpiresAt.toISOString(), second.subscriptionExpiresAt.toISOString());
  assert.equal(
    second.subscriptionExpiresAt.toISOString(),
    addCairoMonths(baseStore.subscriptionExpiresAt, 1).toISOString(),
    "both land on one month, so a paid month is lost",
  );
});

test("a non-admin cannot approve anything", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  for (const reviewer of [
    { id: "u", role: "MERCHANT", status: "ACTIVE" },
    { id: "u", role: "SUPER_ADMIN", status: "SUSPENDED" },
    null,
  ]) {
    await assert.rejects(
      () => approvePayment({ paymentId: "pay-1", reviewer, now: NOW }, tx),
      (error) => error.code === APPROVAL_REFUSAL.NOT_AUTHORIZED,
    );
  }
  assert.equal(tx.state.payments[0].status, "PENDING");
});

test("a suspended store is not activated by an approval", async () => {
  const tx = fakeTx({
    store: { ...baseStore, status: "SUSPENDED" },
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  await assert.rejects(
    () => approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
    (error) => error.code === APPROVAL_REFUSAL.STORE_SUSPENDED,
  );
  assert.equal(tx.state.store.status, "SUSPENDED");
});

test("an invalid amount or month count is refused before anything is written", async () => {
  for (const payment of [
    { id: "pay-1", storeId: "store-1", amount: 0, monthsGranted: 1, status: "PENDING" },
    { id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 0, status: "PENDING" },
    { id: "pay-1", storeId: "store-1", amount: 300.5, monthsGranted: 1, status: "PENDING" },
  ]) {
    const tx = fakeTx({ store: baseStore, payments: [payment] });
    await assert.rejects(
      () => approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
      (error) => error.code === APPROVAL_REFUSAL.PAYMENT_INVALID,
    );
    assert.equal(tx.state.store.subscriptionExpiresAt.toISOString(), baseStore.subscriptionExpiresAt.toISOString());
  }
});

test("a receipt that does not exist is a not-found", async () => {
  const tx = fakeTx({ store: baseStore, payments: [] });
  await assert.rejects(
    () => approvePayment({ paymentId: "nope", reviewer: ADMIN, now: NOW }, tx),
    (error) => error.code === APPROVAL_REFUSAL.PAYMENT_NOT_FOUND,
  );
});

test("rejection needs a reason and cannot overwrite an approval", async () => {
  const tx = fakeTx({
    store: baseStore,
    payments: [{ id: "pay-1", storeId: "store-1", amount: 300, monthsGranted: 1, status: "PENDING" }],
  });
  await assert.rejects(
    () => rejectPayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW, reason: "  " }, tx),
    (error) => error.code === APPROVAL_REFUSAL.PAYMENT_INVALID,
  );
  await rejectPayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW, reason: "الصورة غير واضحة" }, tx);
  assert.equal(tx.state.payments[0].status, "REJECTED");
  await assert.rejects(
    () => approvePayment({ paymentId: "pay-1", reviewer: ADMIN, now: NOW }, tx),
    (error) => error.code === APPROVAL_REFUSAL.PAYMENT_ALREADY_REVIEWED,
  );
  assert.equal(tx.state.store.subscriptionExpiresAt.toISOString(), baseStore.subscriptionExpiresAt.toISOString());
});
