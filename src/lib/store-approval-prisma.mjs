/**
 * The transaction the approval rules run inside, backed by Prisma.
 *
 * Kept apart from store-approval.mjs so the rules stay testable without a
 * database, and so this thin adapter is the only place that knows Prisma.
 *
 * The two guarantees the rules rely on:
 *   - the receipt is claimed with updateMany on status = PENDING, which is a
 *     single conditional UPDATE and therefore atomic;
 *   - the store row is locked with SELECT ... FOR UPDATE inside the same
 *     transaction, so a second approval waits and then reads the new expiry.
 */

/**
 * @param {object} trx a Prisma transaction client, from prisma.$transaction
 */
export function prismaApprovalTx(trx) {
  return {
    async claimPendingPayment({ paymentId, reviewerId, reviewedAt, note, status = "APPROVED" }) {
      const result = await trx.storePayment.updateMany({
        where: { id: paymentId, status: "PENDING" },
        data: {
          status,
          reviewedById: reviewerId,
          reviewedAt,
          reviewNote: note ?? null,
        },
      });
      return result.count;
    },

    async readPayment(paymentId) {
      return trx.storePayment.findUnique({ where: { id: paymentId } });
    },

    async lockStore(storeId) {
      // A no-op lock on a missing row would let two approvals through, so this
      // raises instead: the store must exist to be extended.
      const rows = await trx.$queryRaw`SELECT "id" FROM "Store" WHERE "id" = ${storeId} FOR UPDATE`;
      if (!Array.isArray(rows) || rows.length !== 1) {
        throw new Error("STORE_ROW_NOT_LOCKED");
      }
    },

    async readStore(storeId) {
      return trx.store.findUnique({ where: { id: storeId } });
    },

    async updateStore(storeId, data) {
      return trx.store.update({ where: { id: storeId }, data });
    },
  };
}

/**
 * Run an approval inside one transaction.
 * @param {import("@prisma/client").PrismaClient} prisma
 * @param {(tx: ReturnType<typeof prismaApprovalTx>) => Promise<any>} work
 */
export async function inApprovalTransaction(prisma, work) {
  return prisma.$transaction(
    async (trx) => work(prismaApprovalTx(trx)),
    { isolationLevel: "ReadCommitted", timeout: 15000 },
  );
}
