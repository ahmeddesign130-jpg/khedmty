// Approval against a real Postgres.
//
// These tests need a database, so they live apart from the unit tests and run in
// their own CI job: the point is to prove the two guarantees the fake can only
// describe — a conditional claim that lets exactly one approval through, and a row
// lock that makes two concurrent approvals extend in turn instead of collapsing
// into one paid month.
//
// Skipped, not failed, when DATABASE_URL is not set, so a plain `npm test` on a
// laptop does not need Postgres.

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

const DATABASE_URL = process.env.DATABASE_URL || "";
const enabled = Boolean(DATABASE_URL);
const skip = enabled ? false : "DATABASE_URL is not set";

let PrismaClient;
let approvePayment;
let inApprovalTransaction;
let addCairoMonths;

if (enabled) {
  ({ PrismaClient } = await import("@prisma/client"));
  ({ approvePayment } = await import("../../src/lib/store-approval.mjs"));
  ({ inApprovalTransaction } = await import("../../src/lib/store-approval-prisma.mjs"));
  ({ addCairoMonths } = await import("../../src/lib/subscription.mjs"));
}

const ADMIN = { id: "it-admin", role: "SUPER_ADMIN", status: "ACTIVE" };

async function seed(prisma, { expiresAt = null, status = "ACTIVE", receipts = 1 } = {}) {
  const tag = randomUUID().slice(0, 8);
  const admin = await prisma.user.create({
    data: {
      id: `it-admin-${tag}`,
      email: `it-admin-${tag}@example.test`,
      passwordHash: "x",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  const merchant = await prisma.user.create({
    data: {
      id: `it-merchant-${tag}`,
      email: `it-merchant-${tag}@example.test`,
      passwordHash: "x",
      role: "MERCHANT",
      status: "ACTIVE",
    },
  });
  const store = await prisma.store.create({
    data: {
      id: `it-store-${tag}`,
      slug: `it-store-${tag}`,
      name: "متجر اختبار",
      ownerId: merchant.id,
      status,
      subscriptionExpiresAt: expiresAt,
    },
  });
  const payments = [];
  for (let i = 0; i < receipts; i += 1) {
    payments.push(
      await prisma.storePayment.create({
        data: {
          id: `it-pay-${tag}-${i}`,
          storeId: store.id,
          planName: "شهري",
          amount: 300,
          receiptUrl: "https://example.test/receipt.jpg",
          monthsGranted: 1,
          status: "PENDING",
        },
      }),
    );
  }
  return { admin: { ...admin, role: "SUPER_ADMIN" }, store, payments };
}

async function cleanup(prisma, storeId) {
  await prisma.storePayment.deleteMany({ where: { storeId } });
  await prisma.store.deleteMany({ where: { id: storeId } });
}

test("the same receipt approved twice grants one month, and the second is refused", { skip }, async () => {
  const prisma = new PrismaClient();
  try {
    const start = new Date("2026-12-21T08:00:00Z");
    const { store, payments } = await seed(prisma, { expiresAt: start });
    // Compare against what the database actually holds, so the test measures the
    // month arithmetic and not the driver's timestamp handling.
    const seeded = await prisma.store.findUnique({ where: { id: store.id } });
    const base = seeded.subscriptionExpiresAt;
    const now = new Date("2026-12-21T10:00:00Z");

    const first = await inApprovalTransaction(prisma, (tx) =>
      approvePayment({ paymentId: payments[0].id, reviewer: ADMIN, now }, tx),
    );
    assert.equal(first.status, "ACTIVE");
    assert.equal(first.subscriptionExpiresAt.toISOString(), addCairoMonths(base, 1).toISOString());

    await assert.rejects(
      () =>
        inApprovalTransaction(prisma, (tx) =>
          approvePayment({ paymentId: payments[0].id, reviewer: ADMIN, now }, tx),
        ),
      (error) => error.code === "PAYMENT_ALREADY_REVIEWED",
    );

    const after = await prisma.store.findUnique({ where: { id: store.id } });
    assert.equal(after.subscriptionExpiresAt.toISOString(), addCairoMonths(base, 1).toISOString());
    await cleanup(prisma, store.id);
  } finally {
    await prisma.$disconnect();
  }
});

test("two receipts approved at the same moment grant two months", { skip }, async () => {
  const prisma = new PrismaClient();
  try {
    const start = new Date("2026-12-21T08:00:00Z");
    const { store, payments } = await seed(prisma, { expiresAt: start, receipts: 2 });
    const seeded = await prisma.store.findUnique({ where: { id: store.id } });
    const base = seeded.subscriptionExpiresAt;
    const now = new Date("2026-12-21T10:00:00Z");

    const results = await Promise.allSettled([
      inApprovalTransaction(prisma, (tx) =>
        approvePayment({ paymentId: payments[0].id, reviewer: ADMIN, now }, tx),
      ),
      inApprovalTransaction(prisma, (tx) =>
        approvePayment({ paymentId: payments[1].id, reviewer: ADMIN, now }, tx),
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    assert.equal(fulfilled.length, 2, `both approvals should land, got ${JSON.stringify(results.map((r) => r.status))}`);

    const after = await prisma.store.findUnique({ where: { id: store.id } });
    assert.equal(
      after.subscriptionExpiresAt.toISOString(),
      addCairoMonths(base, 2).toISOString(),
      "two paid months must both be granted",
    );
    await cleanup(prisma, store.id);
  } finally {
    await prisma.$disconnect();
  }
});

test("an expired store is reactivated from the approval, not from the old expiry", { skip }, async () => {
  const prisma = new PrismaClient();
  try {
    const old = new Date("2026-06-01T08:00:00Z");
    const { store, payments } = await seed(prisma, { expiresAt: old });
    const now = new Date("2026-12-21T10:00:00Z");

    const result = await inApprovalTransaction(prisma, (tx) =>
      approvePayment({ paymentId: payments[0].id, reviewer: ADMIN, now }, tx),
    );
    // The old expiry is in the past, so the new one starts from the approval.
    assert.equal(result.subscriptionExpiresAt.toISOString(), addCairoMonths(now, 1).toISOString());
    await cleanup(prisma, store.id);
  } finally {
    await prisma.$disconnect();
  }
});

test("a suspended store is not reactivated by an approval", { skip }, async () => {
  const prisma = new PrismaClient();
  try {
    const { store, payments } = await seed(prisma, { status: "SUSPENDED" });
    const now = new Date("2026-12-21T10:00:00Z");
    await assert.rejects(
      () =>
        inApprovalTransaction(prisma, (tx) =>
          approvePayment({ paymentId: payments[0].id, reviewer: ADMIN, now }, tx),
        ),
      (error) => error.code === "STORE_SUSPENDED",
    );
    const after = await prisma.store.findUnique({ where: { id: store.id } });
    assert.equal(after.status, "SUSPENDED");
    await cleanup(prisma, store.id);
  } finally {
    await prisma.$disconnect();
  }
});
