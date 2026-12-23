// Rollback for 20261223223000_pos_staff_tenant.
//
// Removes the two tenant columns and their indexes. Nothing is lost that cannot be
// rebuilt: both columns are derived from AuditLog (who created the staff account)
// and Store.ownerId, so re-running the forward migration restores them exactly.
//
// Read this before running it: with the columns gone, the staff endpoints fall back
// to listing every staff account on the platform again. Roll the code back in the
// same deploy, or leave this alone.
//
//   node scripts/rollback-pos-staff-tenant.mjs --confirm
//
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (!process.argv.includes("--confirm")) {
    console.log("Refusing to run without --confirm. This removes the staff tenant columns.");
    return;
  }
  const statements = [
    `ALTER TABLE IF EXISTS public."User" DROP CONSTRAINT IF EXISTS "User_staffOwnerId_fkey"`,
    `ALTER TABLE IF EXISTS public."User" DROP CONSTRAINT IF EXISTS "User_staffStoreId_fkey"`,
    `DROP INDEX IF EXISTS public."User_staffOwnerId_idx"`,
    `DROP INDEX IF EXISTS public."User_staffStoreId_idx"`,
    `ALTER TABLE IF EXISTS public."User" DROP COLUMN IF EXISTS "staffOwnerId"`,
    `ALTER TABLE IF EXISTS public."User" DROP COLUMN IF EXISTS "staffStoreId"`,
  ];
  for (const statement of statements) {
    await prisma.$executeRawUnsafe(statement);
    console.log("ok:", statement);
  }
  console.log("Rolled back. Redeploy the previous build so the code matches.");
}

main()
  .catch((error) => {
    console.error("Rollback failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
