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

-- The slug column is not ours to drop; its NOT NULL is restored only if it holds
-- no empty values, so the rollback cannot fail on data the platform created.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Category' AND column_name = 'slug'
  ) AND NOT EXISTS (SELECT 1 FROM public."Category" WHERE "slug" IS NULL) THEN
    ALTER TABLE public."Category" ALTER COLUMN "slug" SET NOT NULL;
  END IF;
END $$;
