-- Rollback for 20261222120000_storefront_categories.
--
-- The column is additive and nullable, so dropping it loses nothing that the
-- platform cannot recreate: a merchant re-files a product under a category.
DROP INDEX IF EXISTS public."StorefrontProduct_categoryId_idx";

ALTER TABLE IF EXISTS public."StorefrontProduct"
  DROP CONSTRAINT IF EXISTS "StorefrontProduct_categoryId_fkey";

ALTER TABLE IF EXISTS public."StorefrontProduct"
  DROP COLUMN IF EXISTS "categoryId";
