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
  "StoreOrder",
  "StorePayment",
  "StorePaymentMethod",
  "StoreGovernorate",
  "Complaint",
  "StorefrontProduct",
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
    let ownerEmail = "none";
    let ownerId = "";
    try {
      const owner = await db.$queryRawUnsafe(
        `SELECT id, email FROM "User" WHERE id = (SELECT "ownerId" FROM "Store" WHERE id = '${store.id}')`,
      );
      ownerEmail = owner?.[0]?.email ?? "none";
      ownerId = owner?.[0]?.id ?? "";
    } catch {
      ownerEmail = "read failed";
    }
    console.log(`  owner: ${ownerEmail}`);
    console.log(`  orders where that user is the customer: ${await count(`SELECT count(*)::int AS n FROM "StoreOrder" WHERE "customerId" = '${ownerId}'`)}`);
  }

  let orders = [];
  try {
    orders = await db.$queryRawUnsafe(
    `SELECT id, "orderNo", status::text AS status, total, "paymentMethod", "storeId", "customerId", "placedAt"::text AS placed
     FROM "StoreOrder" WHERE "orderNo" = 'TG-000001'`,
    );
  } catch (error) {
    console.log(`ORDER TG-000001: read failed (${error?.code ?? "?"})`);
  }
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
    let customerEmail = "none (counter sale)";
    try {
      const customer = await db.$queryRawUnsafe(
        `SELECT email FROM "User" WHERE id = '${order.customerId ?? ""}'`,
      );
      customerEmail = customer?.[0]?.email ?? "none (counter sale)";
    } catch {
      customerEmail = "read failed";
    }
    console.log(`  customer: ${customerEmail}`);
  }

  // One named test identity, asked about separately: what it owns in production.
  const named = await db.$queryRawUnsafe(
    `SELECT id, email, "displayName" AS name, role::text AS role, "createdAt"::text AS created FROM "User" WHERE email = 'togarya-test@example.com'`,
  );
  if (!named.length) {
    console.log("ACCOUNT togarya-test@example.com: not found");
  }
  for (const account of named) {
    console.log(`ACCOUNT ${account.email} · ${account.name} · ${account.role} · created ${account.created}`);
    console.log(`  stores owned: ${await count(`SELECT count(*)::int AS n FROM "Store" WHERE "ownerId" = '${account.id}'`)}`);
    console.log(`  orders as customer: ${await count(`SELECT count(*)::int AS n FROM "StoreOrder" WHERE "customerId" = '${account.id}'`)}`);
    console.log(`  settlements on those orders: ${await count(`SELECT count(*)::int AS n FROM "OrderSettlement" WHERE "orderId" IN (SELECT id FROM "StoreOrder" WHERE "customerId" = '${account.id}')`)}`);
    console.log(`  money events on those orders: ${await count(`SELECT count(*)::int AS n FROM "OrderMoneyEvent" WHERE "orderId" IN (SELECT id FROM "StoreOrder" WHERE "customerId" = '${account.id}')`)}`);
    console.log(`  sales made at the till: ${await count(`SELECT count(*)::int AS n FROM "Sale" WHERE "createdById" = '${account.id}'`)}`);
    console.log(`  complaints filed: ${await count(`SELECT count(*)::int AS n FROM "Complaint" WHERE "customerId" = '${account.id}'`)}`);
    console.log(`  dispatch rows as a courier: ${await count(`SELECT count(*)::int AS n FROM "OrderDispatch" WHERE "mandebId" = '${account.id}' OR "deliveryId" = '${account.id}'`)}`);
  }

  for (const table of ["Store", "StoreOrder", "Product", "User"]) {
    console.log(`TOTAL ${table}: ${await count(`SELECT count(*)::int AS n FROM "${table}"`)}`);
  }
} catch (error) {
  console.log(`Test-data counts stopped: ${error?.code ?? "read failed"}.`);
} finally {
  await db.$disconnect();
}
