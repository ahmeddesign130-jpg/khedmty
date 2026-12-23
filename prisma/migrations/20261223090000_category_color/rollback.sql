-- Rollback for 20261223090000_category_color.
--
-- The colour is a display default the schema can recreate, so dropping it loses
-- nothing a merchant typed.
ALTER TABLE IF EXISTS public."Category"
  DROP COLUMN IF EXISTS "color";
