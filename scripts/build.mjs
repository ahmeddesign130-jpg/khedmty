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

const steps = [
  ["npx", ["prisma", "generate"]],
  ["node", ["scripts/ensure-schema.mjs"]],
  ["node", ["scripts/ensure-pos-schema.mjs"]],
  ["node", ["scripts/ensure-pos-expenses.mjs"]],
  ["node", ["scripts/ensure-merchant-schema.mjs"]],
  ["npx", ["next", "build"]],
];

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
  // The admin the walk needs, so the ban and the identity screens can be reached.
  // The script checks the connection string itself and exits without writing
  // unless it names the preview database.
  run("node", ["scripts/seed-preview-admin.mjs"], { env });
  run("node", ["scripts/seed-preview-couriers.mjs"], { env });
}

for (const [command, args] of steps) run(command, args, { env });
