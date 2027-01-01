/**
 * What the money records say on the preview database, read-only.
 *
 * Runs in a preview build only, against the preview database, and prints the last
 * few store orders with their settlements and money events, so a pressed flow can
 * be read back from the records rather than from the screen. SELECTs only.
 */
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("Money read-back skipped: no connection string.");
  process.exit(0);
}

const db = new PrismaClient({ datasources: { db: { url } } });

try {
  const orders = await db.storeOrder.findMany({
    orderBy: { placedAt: "desc" },
    take: 6,
    select: {
      orderNo: true,
      status: true,
      paymentMethod: true,
      total: true,
      placedAt: true,
      settlements: { select: { party: true, state: true, amount: true, collectedAt: true } },
      moneyEvents: { select: { kind: true, amount: true, method: true, fromParty: true, toParty: true, createdAt: true }, orderBy: { createdAt: "asc" } },
    },
  });
  for (const order of orders) {
    console.log(`ORDER ${order.orderNo} · ${order.status} · ${order.paymentMethod} · ${order.total}`);
    for (const s of order.settlements) {
      console.log(`  SETTLEMENT ${s.party} · ${s.state} · ${s.amount} · collectedAt ${s.collectedAt ? s.collectedAt.toISOString() : "null"}`);
    }
    for (const e of order.moneyEvents) {
      console.log(`  MONEY ${e.kind} · ${e.amount} · ${e.method} · ${e.fromParty}->${e.toParty} · ${e.createdAt.toISOString()}`);
    }
    if (!order.settlements.length && !order.moneyEvents.length) console.log("  (no money records)");
  }
} catch (error) {
  console.log(`Money read-back stopped: ${error?.code ?? "read failed"}.`);
} finally {
  await db.$disconnect();
}
