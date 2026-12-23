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
