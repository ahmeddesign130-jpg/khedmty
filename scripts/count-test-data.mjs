/**
 * How much test data sits in the production database, read-only.
 *
 * Runs in a preview build, where DATABASE_URL still points at production and the
 * preview database has its own URL, so the production connection arrives as
 * PREVIEW_DIFF_PRODUCTION_URL. SELECTs only: no DDL, no writes, no deletes. The
 * connection string is never printed, not even inside an error, so the failure
 * path prints a code only.
 */
import { PrismaClient } from "@prisma/client";

const url = process.env.PREVIEW_DIFF_PRODUCTION_URL;
if (!url) {
  console.log("Test-data counts skipped: no production connection string in this environment.");
  process.exit(0);
}

const db = new PrismaClient({ datasources: { db: { url } } });

const STORE_TABLES = [
  "Product",
  "StoreOrder",
  "StorePayment",
  "StorePaymentMethod",
  "StoreGovernorate",
  "Complaint",
  "StorefrontProduct",
  "StoreSettings",
];

async function count(sql) {
  try {
    const rows = await db.$queryRawUnsafe(sql);
    return Number(rows?.[0]?.n ?? 0);
  } catch {
    return null;
  }
}

try {
  const stores = await db.$queryRawUnsafe(
    `SELECT id, name, slug, status::text AS status, "createdAt"::text AS created FROM "Store" ORDER BY "createdAt"`,
  );
  console.log(`Test data · production holds ${stores.length} stores.`);
  for (const store of stores) {
    console.log(`STORE ${store.name} · ${store.slug} · ${store.status} · created ${store.created}`);
    for (const table of STORE_TABLES) {
      const n = await count(`SELECT count(*)::int AS n FROM "${table}" WHERE "storeId" = '${store.id}'`);
      console.log(`  ${table}: ${n === null ? "no such column" : n}`);
    }
    const owner = await db.$queryRawUnsafe(
      `SELECT id, email, name FROM "User" WHERE id = (SELECT "ownerId" FROM "Store" WHERE id = '${store.id}')`,
    );
    console.log(`  owner: ${owner?.[0]?.email ?? "none"}`);
    console.log(`  owner orders placed by that user: ${await count(`SELECT count(*)::int AS n FROM "StoreOrder" WHERE "customerId" = '${owner?.[0]?.id ?? ""}'`)}`);
  }

  const orders = await db.$queryRawUnsafe(
    `SELECT id, "orderNo", status::text AS status, total, "paymentMethod", "storeId", "customerId", "placedAt"::text AS placed
     FROM "StoreOrder" WHERE "orderNo" = 'TG-000001'`,
  );
  if (!orders.length) {
    console.log("ORDER TG-000001: not found");
  }
  for (const order of orders) {
    console.log(`ORDER ${order.orderNo} · ${order.status} · total ${order.total} · ${order.paymentMethod} · placed ${order.placed}`);
    console.log(`  lines: ${await count(`SELECT count(*)::int AS n FROM "StoreOrderLine" WHERE "orderId" = '${order.id}'`)}`);
    console.log(`  settlements: ${await count(`SELECT count(*)::int AS n FROM "OrderSettlement" WHERE "orderId" = '${order.id}'`)}`);
    console.log(`  moneyEvents: ${await count(`SELECT count(*)::int AS n FROM "OrderMoneyEvent" WHERE "orderId" = '${order.id}'`)}`);
    console.log(`  dispatch: ${await count(`SELECT count(*)::int AS n FROM "OrderDispatch" WHERE "orderId" = '${order.id}'`)}`);
    console.log(`  deliveryFiles: ${await count(`SELECT count(*)::int AS n FROM "OrderDeliveryFile" WHERE "orderId" = '${order.id}'`)}`);
    const customer = await db.$queryRawUnsafe(
      `SELECT email FROM "User" WHERE id = '${order.customerId ?? ""}'`,
    );
    console.log(`  customer: ${customer?.[0]?.email ?? "none (counter sale)"}`);
  }

  for (const table of ["Store", "StoreOrder", "Product", "User"]) {
    console.log(`TOTAL ${table}: ${await count(`SELECT count(*)::int AS n FROM "${table}"`)}`);
  }
} catch (error) {
  console.log(`Test-data counts stopped: ${error?.code ?? "read failed"}.`);
} finally {
  await db.$disconnect();
}
