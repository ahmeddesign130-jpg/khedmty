import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (process.env.VERCEL_ENV === "preview") {
    console.log("Skipping POS schema setup in Vercel Preview.");
    return;
  }
  const statements = [
    "ALTER TYPE \"UserRole\" ADD VALUE IF NOT EXISTS 'STORE_MANAGER'",
    "ALTER TYPE \"UserRole\" ADD VALUE IF NOT EXISTS 'CASHIER'",
    "DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleStatus') THEN CREATE TYPE \"SaleStatus\" AS ENUM ('COMPLETED','VOIDED','REFUNDED'); END IF; END $pos$",
    "DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PurchaseStatus') THEN CREATE TYPE \"PurchaseStatus\" AS ENUM ('DRAFT','RECEIVED','CANCELLED'); END IF; END $pos$",
    "DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StockMovementType') THEN CREATE TYPE \"StockMovementType\" AS ENUM ('PURCHASE','SALE','ADJUSTMENT_IN','ADJUSTMENT_OUT','RETURN_IN','RETURN_OUT'); END IF; END $pos$",
    "CREATE TABLE IF NOT EXISTS \"StoreSettings\" (\"id\" TEXT NOT NULL DEFAULT 'main',\"storeName\" TEXT NOT NULL DEFAULT 'متجري',\"phone\" TEXT,\"address\" TEXT,\"currency\" TEXT NOT NULL DEFAULT 'EGP',\"taxRate\" INTEGER NOT NULL DEFAULT 0,\"receiptNote\" TEXT,\"updatedAt\" TIMESTAMP(3) NOT NULL,CONSTRAINT \"StoreSettings_pkey\" PRIMARY KEY (\"id\"))",
    "CREATE TABLE IF NOT EXISTS \"Category\" (\"id\" TEXT NOT NULL,\"name\" TEXT NOT NULL,\"color\" TEXT NOT NULL DEFAULT '#f47721',\"isActive\" BOOLEAN NOT NULL DEFAULT true,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,\"updatedAt\" TIMESTAMP(3) NOT NULL,CONSTRAINT \"Category_pkey\" PRIMARY KEY (\"id\"))",
    "CREATE TABLE IF NOT EXISTS \"Product\" (\"id\" TEXT NOT NULL,\"sku\" TEXT NOT NULL,\"barcode\" TEXT,\"name\" TEXT NOT NULL,\"description\" TEXT,\"imageUrl\" TEXT,\"unit\" TEXT NOT NULL DEFAULT 'قطعة',\"costPrice\" INTEGER NOT NULL DEFAULT 0,\"salePrice\" INTEGER NOT NULL,\"stockQuantity\" INTEGER NOT NULL DEFAULT 0,\"minStock\" INTEGER NOT NULL DEFAULT 0,\"isActive\" BOOLEAN NOT NULL DEFAULT true,\"categoryId\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,\"updatedAt\" TIMESTAMP(3) NOT NULL,CONSTRAINT \"Product_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"Product_categoryId_fkey\" FOREIGN KEY (\"categoryId\") REFERENCES \"Category\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"Supplier\" (\"id\" TEXT NOT NULL,\"name\" TEXT NOT NULL,\"phone\" TEXT,\"email\" TEXT,\"address\" TEXT,\"notes\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,\"updatedAt\" TIMESTAMP(3) NOT NULL,CONSTRAINT \"Supplier_pkey\" PRIMARY KEY (\"id\"))",
    "CREATE TABLE IF NOT EXISTS \"CashSession\" (\"id\" TEXT NOT NULL,\"userId\" TEXT NOT NULL,\"openingBalance\" INTEGER NOT NULL,\"closingBalance\" INTEGER,\"expectedAmount\" INTEGER,\"difference\" INTEGER,\"openedAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,\"closedAt\" TIMESTAMP(3),CONSTRAINT \"CashSession_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"CashSession_userId_fkey\" FOREIGN KEY (\"userId\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"Sale\" (\"id\" TEXT NOT NULL,\"invoiceNo\" TEXT NOT NULL,\"customerName\" TEXT,\"customerPhone\" TEXT,\"subtotal\" INTEGER NOT NULL,\"discount\" INTEGER NOT NULL DEFAULT 0,\"tax\" INTEGER NOT NULL DEFAULT 0,\"total\" INTEGER NOT NULL,\"paid\" INTEGER NOT NULL,\"changeAmount\" INTEGER NOT NULL DEFAULT 0,\"status\" \"SaleStatus\" NOT NULL DEFAULT 'COMPLETED',\"notes\" TEXT,\"createdById\" TEXT NOT NULL,\"cashSessionId\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT \"Sale_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"Sale_createdById_fkey\" FOREIGN KEY (\"createdById\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT \"Sale_cashSessionId_fkey\" FOREIGN KEY (\"cashSessionId\") REFERENCES \"CashSession\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"SaleItem\" (\"id\" TEXT NOT NULL,\"saleId\" TEXT NOT NULL,\"productId\" TEXT NOT NULL,\"productName\" TEXT NOT NULL,\"sku\" TEXT NOT NULL,\"quantity\" INTEGER NOT NULL,\"unitPrice\" INTEGER NOT NULL,\"unitCost\" INTEGER NOT NULL,\"lineTotal\" INTEGER NOT NULL,CONSTRAINT \"SaleItem_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"SaleItem_saleId_fkey\" FOREIGN KEY (\"saleId\") REFERENCES \"Sale\"(\"id\") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT \"SaleItem_productId_fkey\" FOREIGN KEY (\"productId\") REFERENCES \"Product\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"SalePayment\" (\"id\" TEXT NOT NULL,\"saleId\" TEXT NOT NULL,\"method\" TEXT NOT NULL DEFAULT 'CASH',\"amount\" INTEGER NOT NULL,\"reference\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT \"SalePayment_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"SalePayment_saleId_fkey\" FOREIGN KEY (\"saleId\") REFERENCES \"Sale\"(\"id\") ON DELETE CASCADE ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"Purchase\" (\"id\" TEXT NOT NULL,\"purchaseNo\" TEXT NOT NULL,\"supplierId\" TEXT,\"subtotal\" INTEGER NOT NULL,\"discount\" INTEGER NOT NULL DEFAULT 0,\"total\" INTEGER NOT NULL,\"status\" \"PurchaseStatus\" NOT NULL DEFAULT 'DRAFT',\"notes\" TEXT,\"createdById\" TEXT NOT NULL,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,\"updatedAt\" TIMESTAMP(3) NOT NULL,CONSTRAINT \"Purchase_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"Purchase_supplierId_fkey\" FOREIGN KEY (\"supplierId\") REFERENCES \"Supplier\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE,CONSTRAINT \"Purchase_createdById_fkey\" FOREIGN KEY (\"createdById\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"PurchaseItem\" (\"id\" TEXT NOT NULL,\"purchaseId\" TEXT NOT NULL,\"productId\" TEXT NOT NULL,\"quantity\" INTEGER NOT NULL,\"unitCost\" INTEGER NOT NULL,\"lineTotal\" INTEGER NOT NULL,CONSTRAINT \"PurchaseItem_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"PurchaseItem_purchaseId_fkey\" FOREIGN KEY (\"purchaseId\") REFERENCES \"Purchase\"(\"id\") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT \"PurchaseItem_productId_fkey\" FOREIGN KEY (\"productId\") REFERENCES \"Product\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE)",
    "CREATE TABLE IF NOT EXISTS \"StockMovement\" (\"id\" TEXT NOT NULL,\"productId\" TEXT NOT NULL,\"actorId\" TEXT NOT NULL,\"type\" \"StockMovementType\" NOT NULL,\"quantity\" INTEGER NOT NULL,\"beforeQty\" INTEGER NOT NULL,\"afterQty\" INTEGER NOT NULL,\"reference\" TEXT,\"note\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT \"StockMovement_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"StockMovement_productId_fkey\" FOREIGN KEY (\"productId\") REFERENCES \"Product\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT \"StockMovement_actorId_fkey\" FOREIGN KEY (\"actorId\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE)",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"Category_name_key\" ON \"Category\"(\"name\")",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"Product_sku_key\" ON \"Product\"(\"sku\")",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"Product_barcode_key\" ON \"Product\"(\"barcode\")",
    "CREATE INDEX IF NOT EXISTS \"Product_name_idx\" ON \"Product\"(\"name\")",
    "CREATE INDEX IF NOT EXISTS \"Product_categoryId_isActive_idx\" ON \"Product\"(\"categoryId\",\"isActive\")",
    "CREATE INDEX IF NOT EXISTS \"Product_stockQuantity_idx\" ON \"Product\"(\"stockQuantity\")",
    "CREATE INDEX IF NOT EXISTS \"Supplier_name_idx\" ON \"Supplier\"(\"name\")",
    "CREATE INDEX IF NOT EXISTS \"CashSession_userId_closedAt_idx\" ON \"CashSession\"(\"userId\",\"closedAt\")",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"CashSession_one_open_per_user_key\" ON \"CashSession\"(\"userId\") WHERE \"closedAt\" IS NULL",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"Sale_invoiceNo_key\" ON \"Sale\"(\"invoiceNo\")",
    "CREATE INDEX IF NOT EXISTS \"Sale_createdAt_idx\" ON \"Sale\"(\"createdAt\")",
    "CREATE INDEX IF NOT EXISTS \"Sale_status_createdAt_idx\" ON \"Sale\"(\"status\",\"createdAt\")",
    "CREATE INDEX IF NOT EXISTS \"SaleItem_saleId_idx\" ON \"SaleItem\"(\"saleId\")",
    "CREATE INDEX IF NOT EXISTS \"SaleItem_productId_idx\" ON \"SaleItem\"(\"productId\")",
    "CREATE INDEX IF NOT EXISTS \"SalePayment_saleId_idx\" ON \"SalePayment\"(\"saleId\")",
    "CREATE UNIQUE INDEX IF NOT EXISTS \"Purchase_purchaseNo_key\" ON \"Purchase\"(\"purchaseNo\")",
    "CREATE INDEX IF NOT EXISTS \"Purchase_createdAt_idx\" ON \"Purchase\"(\"createdAt\")",
    "CREATE INDEX IF NOT EXISTS \"PurchaseItem_purchaseId_idx\" ON \"PurchaseItem\"(\"purchaseId\")",
    "CREATE INDEX IF NOT EXISTS \"PurchaseItem_productId_idx\" ON \"PurchaseItem\"(\"productId\")",
    "CREATE INDEX IF NOT EXISTS \"StockMovement_productId_createdAt_idx\" ON \"StockMovement\"(\"productId\",\"createdAt\")",
    "CREATE INDEX IF NOT EXISTS \"StockMovement_actorId_createdAt_idx\" ON \"StockMovement\"(\"actorId\",\"createdAt\")",
    // Phase 1: a per-role discount cap on the store settings.
    "ALTER TABLE IF EXISTS \"StoreSettings\" ADD COLUMN IF NOT EXISTS \"maxCashierDiscountPercent\" INTEGER NOT NULL DEFAULT 10",
    // Phase 1: every reversal of a sale is recorded, with the money that went back out.
    "DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleReversalKind') THEN CREATE TYPE \"SaleReversalKind\" AS ENUM ('VOID','REFUND'); END IF; END $pos$",
    "CREATE TABLE IF NOT EXISTS \"SaleRefund\" (\"id\" TEXT NOT NULL,\"saleId\" TEXT NOT NULL,\"kind\" \"SaleReversalKind\" NOT NULL,\"amount\" INTEGER NOT NULL,\"method\" TEXT NOT NULL DEFAULT 'CASH',\"reason\" TEXT NOT NULL,\"actorId\" TEXT NOT NULL,\"cashSessionId\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT \"SaleRefund_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"SaleRefund_saleId_fkey\" FOREIGN KEY (\"saleId\") REFERENCES \"Sale\"(\"id\") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT \"SaleRefund_actorId_fkey\" FOREIGN KEY (\"actorId\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT \"SaleRefund_cashSessionId_fkey\" FOREIGN KEY (\"cashSessionId\") REFERENCES \"CashSession\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE)",
    "CREATE INDEX IF NOT EXISTS \"SaleRefund_saleId_idx\" ON \"SaleRefund\"(\"saleId\")",
    "CREATE INDEX IF NOT EXISTS \"SaleRefund_cashSessionId_createdAt_idx\" ON \"SaleRefund\"(\"cashSessionId\",\"createdAt\")",
    "CREATE INDEX IF NOT EXISTS \"SaleRefund_createdAt_idx\" ON \"SaleRefund\"(\"createdAt\")",
    // A staff account belongs to the business that created it. Before this, a store
    // manager could list every staff account on the platform: there was no column to
    // scope by. Additive and repeatable; the backfill only fills rows that are empty.
    "ALTER TABLE IF EXISTS \"User\" ADD COLUMN IF NOT EXISTS \"staffOwnerId\" TEXT",
    "ALTER TABLE IF EXISTS \"User\" ADD COLUMN IF NOT EXISTS \"staffStoreId\" TEXT",
    "CREATE INDEX IF NOT EXISTS \"User_staffOwnerId_idx\" ON \"User\"(\"staffOwnerId\")",
    "CREATE INDEX IF NOT EXISTS \"User_staffStoreId_idx\" ON \"User\"(\"staffStoreId\")",
    // The audit trail already records who created each staff account, so the owner
    // is not guessed: it is read back from that record, newest first.
    `UPDATE \"User\" AS u SET \"staffOwnerId\" = src.\"actorId\"
       FROM (SELECT DISTINCT ON (l.\"targetId\") l.\"targetId\", l.\"actorId\"
               FROM \"AuditLog\" l
              WHERE l.action = 'POS_STAFF_CREATED'
              ORDER BY l.\"targetId\", l.\"createdAt\" DESC) AS src
      WHERE u.id = src.\"targetId\" AND u.\"staffOwnerId\" IS NULL`,
    // A staff account filed under a manager who owns a marketplace store also gets
    // that store, so the store-scoped check works the moment a store exists.
    `UPDATE \"User\" AS u SET \"staffStoreId\" = s.id
       FROM \"Store\" s
      WHERE s.\"ownerId\" = u.\"staffOwnerId\" AND u.\"staffStoreId\" IS NULL`
  ];
  for (const statement of statements) await prisma.$executeRawUnsafe(statement);
  console.log("POS schema is ready (additive and repeatable).");
}

main().catch((error) => {
  console.error("POS schema setup failed:", error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
