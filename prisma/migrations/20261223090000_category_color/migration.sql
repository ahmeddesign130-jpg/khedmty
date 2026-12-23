-- The category colour, which the schema has always declared and the production
-- database never received: production was built by `prisma db push` and the
-- ensure scripts, so a column added to the model after that build only exists
-- where something applies it. Reading a category failed with
-- `The column Category.color does not exist in the current database.`
--
-- Idempotent, and additive: an existing row gets the schema's own default.
ALTER TABLE IF EXISTS public."Category"
  ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '#f47721';
