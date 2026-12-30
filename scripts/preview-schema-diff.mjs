/**
 * What the preview database is missing, read-only.
 *
 * The preview database is built from the Prisma models by `db push`, while the
 * production one was built by `db push` plus the ensure scripts over a year of
 * changes. Those two paths can leave different tables behind, and a preview that
 * lacks a table proves nothing about the screens that use it.
 *
 * This reads information_schema on both databases and prints the differences to
 * the build log. It sends nothing but SELECTs: no DDL, no writes, no row data.
 * Both connection strings arrive in the environment and neither is ever printed,
 * not even inside an error, which is why the failure path prints a code only.
 */
import { PrismaClient } from "@prisma/client";

const productionUrl = process.env.PREVIEW_DIFF_PRODUCTION_URL;
const previewUrl = process.env.DATABASE_URL;

const COLUMNS = `
  SELECT table_name, column_name, data_type, is_nullable
  FROM information_schema.columns
  WHERE table_schema = 'public'
  ORDER BY table_name, column_name
`;

function key(row) {
  return `${row.table_name}.${row.column_name}`;
}

function describe(row) {
  return `${row.data_type}${row.is_nullable === "YES" ? " null" : " not null"}`;
}

if (!productionUrl || !previewUrl) {
  console.log("Schema diff skipped: both connection strings are needed.");
  process.exit(0);
}

const production = new PrismaClient({ datasources: { db: { url: productionUrl } } });
const preview = new PrismaClient({ datasources: { db: { url: previewUrl } } });

try {
  const [productionRows, previewRows] = await Promise.all([
    production.$queryRawUnsafe(COLUMNS),
    preview.$queryRawUnsafe(COLUMNS),
  ]);

  const productionMap = new Map(productionRows.map((row) => [key(row), row]));
  const previewMap = new Map(previewRows.map((row) => [key(row), row]));

  const tablesOf = (rows) => new Set(rows.map((row) => row.table_name));
  const productionTables = tablesOf(productionRows);
  const previewTables = tablesOf(previewRows);

  const onlyProductionTables = [...productionTables].filter((table) => !previewTables.has(table)).sort();
  const onlyPreviewTables = [...previewTables].filter((table) => !productionTables.has(table)).sort();
  const onlyProductionColumns = [...productionMap.keys()].filter((column) => !previewMap.has(column)).sort();
  const onlyPreviewColumns = [...previewMap.keys()].filter((column) => !productionMap.has(column)).sort();
  const differentColumns = [...productionMap.keys()]
    .filter((column) => previewMap.has(column) && describe(productionMap.get(column)) !== describe(previewMap.get(column)))
    .sort()
    .map((column) => `${column}: production ${describe(productionMap.get(column))} / preview ${describe(previewMap.get(column))}`);

  const print = (title, list) => {
    console.log(`Schema diff · ${title}: ${list.length}`);
    for (const item of list) console.log(`  ${item}`);
  };

  console.log(`Schema diff · production ${productionTables.size} tables, preview ${previewTables.size} tables.`);
  print("tables in production and not in the preview", onlyProductionTables);
  print("tables in the preview and not in production", onlyPreviewTables);
  print("columns in production and not in the preview", onlyProductionColumns);
  print("columns in the preview and not in production", onlyPreviewColumns);
  print("columns typed differently", differentColumns);
} catch (error) {
  // A code only: a Prisma error can echo the connection string.
  console.log(`Schema diff failed (${error?.code ?? error?.name ?? "unknown"}). Nothing was written.`);
} finally {
  await production.$disconnect().catch(() => {});
  await preview.$disconnect().catch(() => {});
}
