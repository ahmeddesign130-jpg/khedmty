-- Attributes a product can be filtered by.
--
-- Until now a storefront product carried only a name, a description, a unit, a
-- price and a category, so a filter for RAM or storage would have had nothing to
-- read. A category now defines the attributes its products carry, once, and each
-- product records its own values. Filters are built on these rows only: a filter
-- with no values behind it is never shown.
--
-- Additive only: two new tables, no change to an existing one.

CREATE TABLE IF NOT EXISTS public."CategoryAttribute" (
  "id" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "inputType" TEXT NOT NULL DEFAULT 'select',
  "unit" TEXT,
  "options" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isFilterable" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CategoryAttribute_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CategoryAttribute_categoryId_key_key"
  ON public."CategoryAttribute" ("categoryId", "key");
CREATE INDEX IF NOT EXISTS "CategoryAttribute_categoryId_sortOrder_idx"
  ON public."CategoryAttribute" ("categoryId", "sortOrder");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CategoryAttribute_categoryId_fkey') THEN
    ALTER TABLE public."CategoryAttribute"
      ADD CONSTRAINT "CategoryAttribute_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES public."Category"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public."StorefrontProductAttribute" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "attributeId" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StorefrontProductAttribute_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StorefrontProductAttribute_productId_attributeId_key"
  ON public."StorefrontProductAttribute" ("productId", "attributeId");
CREATE INDEX IF NOT EXISTS "StorefrontProductAttribute_attributeId_value_idx"
  ON public."StorefrontProductAttribute" ("attributeId", "value");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StorefrontProductAttribute_productId_fkey') THEN
    ALTER TABLE public."StorefrontProductAttribute"
      ADD CONSTRAINT "StorefrontProductAttribute_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES public."StorefrontProduct"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StorefrontProductAttribute_attributeId_fkey') THEN
    ALTER TABLE public."StorefrontProductAttribute"
      ADD CONSTRAINT "StorefrontProductAttribute_attributeId_fkey"
      FOREIGN KEY ("attributeId") REFERENCES public."CategoryAttribute"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
