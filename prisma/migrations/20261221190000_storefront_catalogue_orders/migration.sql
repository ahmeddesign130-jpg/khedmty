-- A storefront catalogue, and orders a customer can place against it.
--
-- Two ideas stay separate on purpose:
--   * Product is what a shop keeps in its own till: stock, cost, barcode.
--   * StorefrontProduct is what that shop chooses to show the public: a name, a
--     price, a picture. It may point at an inventory Product, but only when the
--     shop links them; nothing is mapped automatically.
-- So no column is added to Product, and no existing value is read or rewritten.
--
-- Additive only: new types, new tables, one function. Nothing is dropped,
-- renamed or backfilled here. An inventory product reaches a storefront only
-- through a deliberate, reversible backfill run behind a flag.
--
-- Written to be safe to run twice, because production has no Prisma migration
-- history: this file is applied with psql, and CI runs it, then the rollback,
-- then it again, against a throwaway database.

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StoreOrderStatus') THEN
    CREATE TYPE "StoreOrderStatus" AS ENUM (
      'PENDING_PAYMENT', 'PAID', 'PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'
    );
  END IF;
END $$;

-- The shop's public catalogue.
CREATE TABLE IF NOT EXISTS "StorefrontProduct" (
  "id"                 TEXT NOT NULL,
  "storeId"            TEXT NOT NULL,
  "inventoryProductId" TEXT,
  "name"               TEXT NOT NULL,
  "description"        TEXT,
  "imageUrl"           TEXT,
  "unit"               TEXT NOT NULL DEFAULT 'قطعة',
  "price"              INTEGER NOT NULL,
  "isPublished"        BOOLEAN NOT NULL DEFAULT false,
  "sortOrder"          INTEGER NOT NULL DEFAULT 0,
  "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"          TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StorefrontProduct_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StorefrontProduct_storeId_inventoryProductId_key"
  ON "StorefrontProduct" ("storeId", "inventoryProductId");
CREATE INDEX IF NOT EXISTS "StorefrontProduct_storeId_isPublished_idx"
  ON "StorefrontProduct" ("storeId", "isPublished");

-- One customer order, placed at one store.
CREATE TABLE IF NOT EXISTS "StoreOrder" (
  "id"           TEXT NOT NULL,
  "orderNo"      TEXT NOT NULL,
  "storeId"      TEXT NOT NULL,
  "customerId"   TEXT NOT NULL,
  "status"       "StoreOrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "goodsTotal"   INTEGER NOT NULL,
  "deliveryFee"  INTEGER NOT NULL DEFAULT 0,
  "total"        INTEGER NOT NULL,
  "addressText"  TEXT,
  "customerNote" TEXT,
  "placedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StoreOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StoreOrder_orderNo_key" ON "StoreOrder" ("orderNo");
CREATE INDEX IF NOT EXISTS "StoreOrder_storeId_status_idx" ON "StoreOrder" ("storeId", "status");
CREATE INDEX IF NOT EXISTS "StoreOrder_customerId_placedAt_idx" ON "StoreOrder" ("customerId", "placedAt");

-- The line keeps the price and the name as they were when the order was placed,
-- so a later edit in the catalogue cannot rewrite what the customer agreed to.
CREATE TABLE IF NOT EXISTS "StoreOrderLine" (
  "id"                  TEXT NOT NULL,
  "orderId"             TEXT NOT NULL,
  "storefrontProductId" TEXT,
  "nameSnapshot"        TEXT NOT NULL,
  "unitSnapshot"        TEXT NOT NULL,
  "unitPrice"           INTEGER NOT NULL,
  "quantity"            INTEGER NOT NULL,
  "lineTotal"           INTEGER NOT NULL,
  "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StoreOrderLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "StoreOrderLine_orderId_idx" ON "StoreOrderLine" ("orderId");

-- Transaction numbers: one row per scope, incremented under a row lock so two
-- concurrent orders can never take the same number.
CREATE TABLE IF NOT EXISTS "NumberSequence" (
  "scope" TEXT NOT NULL,
  "next"  INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "NumberSequence_pkey" PRIMARY KEY ("scope")
);

CREATE OR REPLACE FUNCTION next_document_number(p_scope TEXT) RETURNS INTEGER AS $$
DECLARE
  v_taken INTEGER;
BEGIN
  INSERT INTO "NumberSequence" ("scope", "next") VALUES (p_scope, 2)
    ON CONFLICT ("scope") DO UPDATE SET "next" = "NumberSequence"."next" + 1
    RETURNING "next" - 1 INTO v_taken;
  RETURN v_taken;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StorefrontProduct_storeId_fkey') THEN
    ALTER TABLE "StorefrontProduct" ADD CONSTRAINT "StorefrontProduct_storeId_fkey"
      FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StorefrontProduct_inventoryProductId_fkey') THEN
    ALTER TABLE "StorefrontProduct" ADD CONSTRAINT "StorefrontProduct_inventoryProductId_fkey"
      FOREIGN KEY ("inventoryProductId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StoreOrder_storeId_fkey') THEN
    ALTER TABLE "StoreOrder" ADD CONSTRAINT "StoreOrder_storeId_fkey"
      FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StoreOrder_customerId_fkey') THEN
    ALTER TABLE "StoreOrder" ADD CONSTRAINT "StoreOrder_customerId_fkey"
      FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StoreOrderLine_orderId_fkey') THEN
    ALTER TABLE "StoreOrderLine" ADD CONSTRAINT "StoreOrderLine_orderId_fkey"
      FOREIGN KEY ("orderId") REFERENCES "StoreOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StoreOrderLine_storefrontProductId_fkey') THEN
    ALTER TABLE "StoreOrderLine" ADD CONSTRAINT "StoreOrderLine_storefrontProductId_fkey"
      FOREIGN KEY ("storefrontProductId") REFERENCES "StorefrontProduct"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
