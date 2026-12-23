-- The category table in production is older than the model.
--
-- Production was built by `prisma db push` and the ensure scripts, so a column
-- added to the model after that build only exists where something applies it.
-- Reading a category failed with, in turn,
--   `The column Category.color does not exist in the current database.`
--   `The column Category.updatedAt does not exist in the current database.`
-- so every column the model declares and the table may lack is added here, in one
-- place, idempotently, with the schema's own defaults.
ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '#B45309';

ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- updatedAt is @updatedAt in the schema, which means the client sets it and the
-- database carries no default. Adding it with a default would leave the table
-- permanently different from the schema (prisma migrate diff caught exactly that),
-- so it is added empty, filled, then made NOT NULL without a default.
ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3);

UPDATE public."Category"
  SET "updatedAt" = COALESCE("createdAt", CURRENT_TIMESTAMP)
  WHERE "updatedAt" IS NULL;

ALTER TABLE IF EXISTS public."Category"
  ALTER COLUMN "updatedAt" SET NOT NULL;

ALTER TABLE IF EXISTS public."Category"
  ALTER COLUMN "updatedAt" DROP DEFAULT;
