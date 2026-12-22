-- A marketplace category for a storefront product.
--
-- The category list is the platform's own (the same one the POS files inventory
-- under), so a customer browsing a category sees every store's products in it.
-- Nullable: a product without a category is still sold from its store page, it
-- just does not appear on a category page. Idempotent, so it can be applied to a
-- database that already has the column.
ALTER TABLE IF EXISTS public."StorefrontProduct"
  ADD COLUMN IF NOT EXISTS "categoryId" TEXT;

DO $$
BEGIN
  ALTER TABLE IF EXISTS public."StorefrontProduct"
    ADD CONSTRAINT "StorefrontProduct_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES public."Category"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "StorefrontProduct_categoryId_idx"
  ON public."StorefrontProduct"("categoryId");
