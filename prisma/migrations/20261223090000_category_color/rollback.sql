-- Rollback for 20261223090000_category_color.
--
-- The colour and the timestamps are defaults the schema can recreate, and
-- dropping them loses nothing a merchant typed.
ALTER TABLE IF EXISTS public."Category"
  DROP COLUMN IF EXISTS "updatedAt";

ALTER TABLE IF EXISTS public."Category"
  DROP COLUMN IF EXISTS "createdAt";

ALTER TABLE IF EXISTS public."Category"
  DROP COLUMN IF EXISTS "isActive";

ALTER TABLE IF EXISTS public."Category"
  DROP COLUMN IF EXISTS "color";

-- The slug column is not ours to drop, and restoring its NOT NULL is not part of
-- this migration: relaxing it was a one-way repair of a column the model does not
-- declare. Referencing it here fails on any database that never had it, which is
-- exactly what the rollback check caught.
