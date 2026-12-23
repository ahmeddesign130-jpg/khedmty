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
  ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '#f47721';

ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
