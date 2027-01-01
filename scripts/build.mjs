import { spawnSync } from "node:child_process";
import { isPreviewBuild, previewDatabaseUrl } from "../src/lib/preview-db.mjs";

/**
 * The build, with one branch for previews.
 *
 * Production runs exactly the steps it ran before. A preview runs the same steps
 * against a database of its own inside the same instance, created here if it is
 * missing, so nothing a preview does can reach the production tables.
 */
function run(command, args, { env, input, allowFailure = false } = {}) {
  const result = spawnSync(command, args, { stdio: input ? ["pipe", "inherit", "inherit"] : "inherit", env: env ?? process.env, input });
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`${command} ${args.join(" ")} failed with ${result.status}`);
  }
  return result.status === 0;
}

const schemaSteps = [
  ["npx", ["prisma", "generate"]],
  ["node", ["scripts/ensure-schema.mjs"]],
  ["node", ["scripts/ensure-pos-schema.mjs"]],
  ["node", ["scripts/ensure-pos-expenses.mjs"]],
  ["node", ["scripts/ensure-merchant-schema.mjs"]],
];
const buildStep = ["npx", ["next", "build"]];

let env = process.env;
if (isPreviewBuild()) {
  const { url, name, productionName } = previewDatabaseUrl();
  console.log(`Preview build: using database "${name}" instead of "${productionName}".`);
  // The only statement this build ever sends to the production database name:
  // create the preview database if it is not there yet. Creating an existing
  // database fails harmlessly, which is why the failure is allowed here.
  run(
    "npx",
    ["prisma", "db", "execute", "--url", process.env.DATABASE_URL, "--stdin"],
    { input: `CREATE DATABASE "${name}";`, allowFailure: true },
  );
  env = { ...process.env, DATABASE_URL: url };
  // The preview database starts empty, and the compatibility scripts step aside
  // in a preview (they were written when a preview shared production's tables).
  // A plain push builds the schema from the Prisma models, which is what a fresh
  // database needs; there is no data in it to lose.
  run("npx", ["prisma", "db", "push", "--skip-generate"], { env });

}

for (const [command, args] of schemaSteps) run(command, args, { env });

if (isPreviewBuild()) {
  // The people the walk needs. They run after the migrations, because the
  // migrations are what put the governorates in the database and a courier
  // cannot be placed without one. Both scripts check the connection string and
  // write nothing unless it names the preview database.
  run("node", ["scripts/seed-preview-admin.mjs"], { env });
  run("node", ["scripts/seed-preview-couriers.mjs"], { env });
  // Read-only: information_schema on production and on the preview, so the build
  // log says what else the preview database was missing. SELECTs only.
  run("node", ["scripts/preview-schema-diff.mjs"], {
    env: { ...env, PREVIEW_DIFF_PRODUCTION_URL: process.env.DATABASE_URL },
  });
  // Read-only: what the preview database's money records say, so a pressed
  // order can be read back from the records. SELECTs only.
  run("node", ["scripts/read-order-money.mjs"], { env });
  // Read-only counts of the test data in production. SELECTs only.
  run("node", ["scripts/count-test-data.mjs"], {
    env: { ...env, PREVIEW_DIFF_PRODUCTION_URL: process.env.DATABASE_URL },
  });
}

run(buildStep[0], buildStep[1], { env });
