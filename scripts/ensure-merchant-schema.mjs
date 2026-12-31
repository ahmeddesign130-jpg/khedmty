import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { pointsAtPreviewDatabase } from "../src/lib/preview-db.mjs";

/**
 * The merchant marketplace schema, applied to whatever database this build runs
 * against.
 *
 * Production was built by `prisma db push` and the ensure scripts, so it has no
 * migration history: a migration folder only reaches it when something runs it.
 * This script runs the merchant migrations themselves — the same files CI
 * applies, rolls back and applies again — so the files stay the single source of
 * truth and production cannot drift from them.
 *
 * Every statement in those files is idempotent, so running this on a database
 * that already has the schema changes nothing.
 */

const MIGRATIONS = [
  "20261221150000_merchant_marketplace",
  "20261221190000_storefront_catalogue_orders",
  "20261221220000_merchant_identity",
  "20261221223000_complaints",
  "20261222120000_storefront_categories",
  "20261223090000_category_color",
  "20261223120000_cart_checkout",
  "20261223140000_test_data_and_delivery_fee",
  "20261223150000_payment_details",
  "20261223160000_payment_before_store",
  "20261223233000_product_attributes",
  "20261224033000_english_plan_names",
  "20261224090000_per_order_delivery",
  "20261224113000_order_payment_method",
  "20261228200000_store_id_verification",
  "20261228210000_out_for_delivery",
  "20261228220000_governorates",
  "20261228230000_delivery_refused",
  "20261228233000_account_ban",
  "20261229120000_settlement_ledger",
  "20261229140000_person_identity",
  "20261230230000_counter_sales",
  "20261230235900_delivery_chain",
  "20261231001000_dispatch_delivered",
];

/**
 * Split one migration file into single statements.
 *
 * Prisma sends one statement per call, so a file cannot go through in one piece.
 * Dollar-quoted blocks (DO $$ ... $$) contain semicolons of their own, so they
 * are tracked and kept whole, and `--` comments are dropped.
 */
export function splitStatements(sql) {
  const statements = [];
  let current = "";
  let delimiter = null;

  for (let index = 0; index < sql.length; index += 1) {
    if (delimiter) {
      if (sql.startsWith(delimiter, index)) {
        current += delimiter;
        index += delimiter.length - 1;
        delimiter = null;
        continue;
      }
      current += sql[index];
      continue;
    }

    const open = /^\$[A-Za-z_]*\$/.exec(sql.slice(index));
    if (open) {
      delimiter = open[0];
      current += open[0];
      index += open[0].length - 1;
      continue;
    }

    if (sql[index] === "-" && sql[index + 1] === "-") {
      const end = sql.indexOf("\n", index);
      if (end === -1) break;
      index = end;
      continue;
    }

    if (sql[index] === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      continue;
    }

    current += sql[index];
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

async function main() {
  // A preview used to share production's tables, so it had to keep its hands off
  // them. Now a preview runs on its own database, and skipping the migrations
  // left it without the data they carry — no governorates, so no delivery area
  // and no courier could be placed. The skip stays only for a preview that is
  // somehow pointed at a database that is not the preview one.
  if (process.env.VERCEL_ENV === "preview" && !pointsAtPreviewDatabase(process.env.DATABASE_URL)) {
    console.log("Skipping merchant schema setup: this preview is not on the preview database.");
    return;
  }

  const prisma = new PrismaClient();
  let applied = 0;

  try {
    for (const name of MIGRATIONS) {
      const path = join(process.cwd(), "prisma", "migrations", name, "migration.sql");
      const statements = splitStatements(readFileSync(path, "utf8"));
      for (const statement of statements) {
        await prisma.$executeRawUnsafe(statement);
        applied += 1;
      }
      console.log(`Merchant schema: ${name} (${statements.length} statements)`);
    }
    console.log(`Merchant schema ready, ${applied} statements applied.`);
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectRun = process.argv[1] ? process.argv[1].endsWith("ensure-merchant-schema.mjs") : false;

if (isDirectRun) {
  main().catch((error) => {
    console.error("Merchant schema setup failed:", error);
    process.exitCode = 1;
  });
}
