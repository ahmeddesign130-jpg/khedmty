import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


async function ensurePosSchema() {
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'STORE_MANAGER\'');
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'CASHIER\'');
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleStatus') THEN CREATE TYPE "SaleStatus" AS ENUM ('COMPLETED','VOIDED','REFUNDED'); END IF; END $posimport { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


async function ensurePosSchema() {
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'STORE_MANAGER\'');
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'CASHIER\'');
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleStatus') THEN CREATE TYPE "SaleStatus" AS ENUM ('COMPLETED','VOIDED','REFUNDED'); );
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PurchaseStatus') THEN CREATE TYPE "PurchaseStatus" AS ENUM ('DRAFT','RECEIVED','CANCELLED'); END IF; END $posimport { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


async function ensurePosSchema() {
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'STORE_MANAGER\'');
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'CASHIER\'');
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleStatus') THEN CREATE TYPE "SaleStatus" AS ENUM ('COMPLETED','VOIDED','REFUNDED'); END IF; END $`);
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PurchaseStatus') THEN CREATE TYPE "PurchaseStatus" AS ENUM ('DRAFT','RECEIVED','CANCELLED'); );
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StockMovementType') THEN CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE','SALE','ADJUSTMENT_IN','ADJUSTMENT_OUT','RETURN_IN','RETURN_OUT'); END IF; END $posimport { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


async function ensurePosSchema() {
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'STORE_MANAGER\'');
  await prisma.$executeRawUnsafe('ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS \'CASHIER\'');
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SaleStatus') THEN CREATE TYPE "SaleStatus" AS ENUM ('COMPLETED','VOIDED','REFUNDED'); END IF; END $`);
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PurchaseStatus') THEN CREATE TYPE "PurchaseStatus" AS ENUM ('DRAFT','RECEIVED','CANCELLED'); END IF; END $`);
  await prisma.$executeRawUnsafe(`DO $pos$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StockMovementType') THEN CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE','SALE','ADJUSTMENT_IN','ADJUSTMENT_OUT','RETURN_IN','RETURN_OUT'); );

  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "StoreSettings" ("id" TEXT NOT NULL DEFAULT 'main',"storeName" TEXT NOT NULL DEFAULT 'متجري',"phone" TEXT,"address" TEXT,"currency" TEXT NOT NULL DEFAULT 'EGP',"taxRate" INTEGER NOT NULL DEFAULT 0,"receiptNote" TEXT,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "StoreSettings_pkey" PRIMARY KEY ("id"))`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Category" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"color" TEXT NOT NULL DEFAULT '#f47721',"isActive" BOOLEAN NOT NULL DEFAULT true,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Category_pkey" PRIMARY KEY ("id"))`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Product" ("id" TEXT NOT NULL,"sku" TEXT NOT NULL,"barcode" TEXT,"name" TEXT NOT NULL,"description" TEXT,"imageUrl" TEXT,"unit" TEXT NOT NULL DEFAULT 'قطعة',"costPrice" INTEGER NOT NULL DEFAULT 0,"salePrice" INTEGER NOT NULL,"stockQuantity" INTEGER NOT NULL DEFAULT 0,"minStock" INTEGER NOT NULL DEFAULT 0,"isActive" BOOLEAN NOT NULL DEFAULT true,"categoryId" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Product_pkey" PRIMARY KEY ("id"),CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Supplier" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"phone" TEXT,"email" TEXT,"address" TEXT,"notes" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id"))`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "CashSession" ("id" TEXT NOT NULL,"userId" TEXT NOT NULL,"openingBalance" INTEGER NOT NULL,"closingBalance" INTEGER,"expectedAmount" INTEGER,"difference" INTEGER,"openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"closedAt" TIMESTAMP(3),CONSTRAINT "CashSession_pkey" PRIMARY KEY ("id"),CONSTRAINT "CashSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Sale" ("id" TEXT NOT NULL,"invoiceNo" TEXT NOT NULL,"customerName" TEXT,"customerPhone" TEXT,"subtotal" INTEGER NOT NULL,"discount" INTEGER NOT NULL DEFAULT 0,"tax" INTEGER NOT NULL DEFAULT 0,"total" INTEGER NOT NULL,"paid" INTEGER NOT NULL,"changeAmount" INTEGER NOT NULL DEFAULT 0,"status" "SaleStatus" NOT NULL DEFAULT 'COMPLETED',"notes" TEXT,"createdById" TEXT NOT NULL,"cashSessionId" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "Sale_pkey" PRIMARY KEY ("id"),CONSTRAINT "Sale_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT "Sale_cashSessionId_fkey" FOREIGN KEY ("cashSessionId") REFERENCES "CashSession"("id") ON DELETE SET NULL ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "SaleItem" ("id" TEXT NOT NULL,"saleId" TEXT NOT NULL,"productId" TEXT NOT NULL,"productName" TEXT NOT NULL,"sku" TEXT NOT NULL,"quantity" INTEGER NOT NULL,"unitPrice" INTEGER NOT NULL,"unitCost" INTEGER NOT NULL,"lineTotal" INTEGER NOT NULL,CONSTRAINT "SaleItem_pkey" PRIMARY KEY ("id"),CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "SaleItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "SalePayment" ("id" TEXT NOT NULL,"saleId" TEXT NOT NULL,"method" TEXT NOT NULL DEFAULT 'CASH',"amount" INTEGER NOT NULL,"reference" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "SalePayment_pkey" PRIMARY KEY ("id"),CONSTRAINT "SalePayment_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Purchase" ("id" TEXT NOT NULL,"purchaseNo" TEXT NOT NULL,"supplierId" TEXT,"subtotal" INTEGER NOT NULL,"discount" INTEGER NOT NULL DEFAULT 0,"total" INTEGER NOT NULL,"status" "PurchaseStatus" NOT NULL DEFAULT 'DRAFT',"notes" TEXT,"createdById" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id"),CONSTRAINT "Purchase_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE,CONSTRAINT "Purchase_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "PurchaseItem" ("id" TEXT NOT NULL,"purchaseId" TEXT NOT NULL,"productId" TEXT NOT NULL,"quantity" INTEGER NOT NULL,"unitCost" INTEGER NOT NULL,"lineTotal" INTEGER NOT NULL,CONSTRAINT "PurchaseItem_pkey" PRIMARY KEY ("id"),CONSTRAINT "PurchaseItem_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "PurchaseItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`);
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "StockMovement" ("id" TEXT NOT NULL,"productId" TEXT NOT NULL,"actorId" TEXT NOT NULL,"type" "StockMovementType" NOT NULL,"quantity" INTEGER NOT NULL,"beforeQty" INTEGER NOT NULL,"afterQty" INTEGER NOT NULL,"reference" TEXT,"note" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id"),CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT "StockMovement_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`);

  const indexes = [
    'CREATE UNIQUE INDEX IF NOT EXISTS "Category_name_key" ON "Category"("name")',
    'CREATE UNIQUE INDEX IF NOT EXISTS "Product_sku_key" ON "Product"("sku")',
    'CREATE UNIQUE INDEX IF NOT EXISTS "Product_barcode_key" ON "Product"("barcode")',
    'CREATE INDEX IF NOT EXISTS "Product_name_idx" ON "Product"("name")',
    'CREATE INDEX IF NOT EXISTS "Product_categoryId_isActive_idx" ON "Product"("categoryId","isActive")',
    'CREATE INDEX IF NOT EXISTS "Product_stockQuantity_idx" ON "Product"("stockQuantity")',
    'CREATE INDEX IF NOT EXISTS "Supplier_name_idx" ON "Supplier"("name")',
    'CREATE INDEX IF NOT EXISTS "CashSession_userId_closedAt_idx" ON "CashSession"("userId","closedAt")',
    'CREATE UNIQUE INDEX IF NOT EXISTS "Sale_invoiceNo_key" ON "Sale"("invoiceNo")',
    'CREATE INDEX IF NOT EXISTS "Sale_createdAt_idx" ON "Sale"("createdAt")',
    'CREATE INDEX IF NOT EXISTS "Sale_status_createdAt_idx" ON "Sale"("status","createdAt")',
    'CREATE INDEX IF NOT EXISTS "SaleItem_saleId_idx" ON "SaleItem"("saleId")',
    'CREATE INDEX IF NOT EXISTS "SaleItem_productId_idx" ON "SaleItem"("productId")',
    'CREATE INDEX IF NOT EXISTS "SalePayment_saleId_idx" ON "SalePayment"("saleId")',
    'CREATE UNIQUE INDEX IF NOT EXISTS "Purchase_purchaseNo_key" ON "Purchase"("purchaseNo")',
    'CREATE INDEX IF NOT EXISTS "Purchase_createdAt_idx" ON "Purchase"("createdAt")',
    'CREATE INDEX IF NOT EXISTS "PurchaseItem_purchaseId_idx" ON "PurchaseItem"("purchaseId")',
    'CREATE INDEX IF NOT EXISTS "PurchaseItem_productId_idx" ON "PurchaseItem"("productId")',
    'CREATE INDEX IF NOT EXISTS "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId","createdAt")',
    'CREATE INDEX IF NOT EXISTS "StockMovement_actorId_createdAt_idx" ON "StockMovement"("actorId","createdAt")',
  ];
  for (const sql of indexes) await prisma.$executeRawUnsafe(sql);
}

async function main() {
  // Preview builds must not mutate the production database or depend on its availability.
  // The additive compatibility repair runs in production and in the isolated CI database.
  if (process.env.VERCEL_ENV === "preview") {
    console.log("Skipping database schema compatibility repair in Vercel Preview.");
    return;
  }
  await ensurePosSchema();

  // Legacy production databases can retain a required Order.publicCode column
  // even though the current Prisma Order model no longer writes that field.
  // Normalize legacy schema constraints before production builds without changing or deleting existing values.
  await prisma.$executeRawUnsafe(`
    DO $order_legacy_public_code$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'Order'
          AND column_name = 'publicCode' AND is_nullable = 'NO'
      ) THEN
        ALTER TABLE public."Order" ALTER COLUMN "publicCode" DROP NOT NULL;
      END IF;
    END
    $order_legacy_public_code$;
  `);

  if (process.env.VERCEL_ENV === "production" && process.env.SCHEMA_SYNC_ON_BUILD !== "true") {
    // Apply only additive compatibility changes required by the current production release.
    await prisma.$executeRawUnsafe(`ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'WAITING_PROVIDER_ACCEPTANCE'`);
    await prisma.$executeRawUnsafe('ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "receivingCompany" TEXT, ADD COLUMN IF NOT EXISTS "receivingNumber" TEXT, ADD COLUMN IF NOT EXISTS "availableBalance" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "reservedBalance" INTEGER NOT NULL DEFAULT 0');
    await prisma.$executeRawUnsafe('ALTER TABLE "Order" ALTER COLUMN "serviceId" DROP NOT NULL');
    // Older marketplace databases may retain a required publicCode column on Order.
    // It is no longer part of the current Order model; allow new mediation rows to omit it.
    await prisma.$executeRawUnsafe(`
      DO $order_legacy_public_code$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'Order'
            AND column_name = 'publicCode' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE public."Order" ALTER COLUMN "publicCode" DROP NOT NULL;
        END IF;
      END
      $order_legacy_public_code$;
    `);
    console.log("Applied additive production schema updates for provider wallets and mediation orders.");
    return;
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to apply the additive schema compatibility check.");
  }

  // Additive, repeatable compatibility repair for the email-verification release.
  // It never drops or rewrites existing records.
  await prisma.$executeRawUnsafe(
    'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "termsAcceptedAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "termsVersion" TEXT'
  );

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "EmailOtp" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "codeHash" TEXT NOT NULL,
      "expiresAt" TIMESTAMP(3) NOT NULL,
      "attempts" INTEGER NOT NULL DEFAULT 0,
      "consumedAt" TIMESTAMP(3),
      "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EmailOtp_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "EmailOtp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await prisma.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS "EmailOtp_userId_key" ON "EmailOtp"("userId")');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "EmailOtp_expiresAt_idx" ON "EmailOtp"("expiresAt")');

  // Add the missing platform configuration table without altering existing records.
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "Order"
      ADD COLUMN IF NOT EXISTS "servicePrice" INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "commissionRate" INTEGER NOT NULL DEFAULT 20,
      ADD COLUMN IF NOT EXISTS "commission" INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "providerNet" INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "total" INTEGER NOT NULL DEFAULT 0
  `);
  await prisma.$executeRawUnsafe('ALTER TABLE "Order" ALTER COLUMN "commissionRate" SET DEFAULT 20');
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "PlatformSettings" (
      "id" TEXT NOT NULL DEFAULT 'main',
      "commissionRate" INTEGER NOT NULL DEFAULT 20,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
    )
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "PlatformSettings"
      ADD COLUMN IF NOT EXISTS "commissionRate" INTEGER NOT NULL DEFAULT 20,
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  `);
  await prisma.$executeRawUnsafe('ALTER TABLE "PlatformSettings" ALTER COLUMN "commissionRate" SET DEFAULT 20');

  // Additive order workflow state; safe to run repeatedly on every build.
  await prisma.$executeRawUnsafe(`ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'WAITING_PROVIDER_ACCEPTANCE'`);
  await prisma.$executeRawUnsafe('ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS \'DELIVERY_REVIEW\'');

  // Restore the required payment amount column on legacy databases without losing payment rows.
  // Existing non-null amounts are preserved; missing values are derived from the linked order total.
  await prisma.$executeRawUnsafe('ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "amount" INTEGER');
  await prisma.$executeRawUnsafe('UPDATE "Payment" AS p SET "amount" = o."total" FROM "Order" AS o WHERE p."orderId" = o."id" AND p."amount" IS NULL');
  await prisma.$executeRawUnsafe('UPDATE "Payment" SET "amount" = 0 WHERE "amount" IS NULL');
  await prisma.$executeRawUnsafe('ALTER TABLE "Payment" ALTER COLUMN "amount" SET DEFAULT 0');
  await prisma.$executeRawUnsafe('ALTER TABLE "Payment" ALTER COLUMN "amount" SET NOT NULL');

  // Additive payment-review metadata; safe to run repeatedly on every build.
  // Legacy production databases may not yet have the payment method field.
  // Preserve existing payments and give older rows a neutral method value.
  await prisma.$executeRawUnsafe(`ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "method" TEXT NOT NULL DEFAULT 'OTHER'`);
  await prisma.$executeRawUnsafe('ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "receiptUrl" TEXT, ADD COLUMN IF NOT EXISTS "reviewNote" TEXT, ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3)');
  await prisma.$executeRawUnsafe('ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "transferReference" TEXT, ADD COLUMN IF NOT EXISTS "transferDate" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "aiReceiptStatus" TEXT, ADD COLUMN IF NOT EXISTS "aiReceiptAmount" INTEGER, ADD COLUMN IF NOT EXISTS "aiReceiptConfidence" INTEGER, ADD COLUMN IF NOT EXISTS "aiReceiptNotes" TEXT, ADD COLUMN IF NOT EXISTS "aiReceiptCheckedAt" TIMESTAMP(3)');

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "OrderDeliveryFile" (
      "id" TEXT NOT NULL,
      "orderId" TEXT NOT NULL,
      "uploaderId" TEXT NOT NULL,
      "objectPath" TEXT NOT NULL,
      "fileName" TEXT NOT NULL,
      "mimeType" TEXT NOT NULL,
      "sizeBytes" INTEGER NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "OrderDeliveryFile_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "OrderDeliveryFile_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await prisma.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS "OrderDeliveryFile_objectPath_key" ON "OrderDeliveryFile"("objectPath")');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "OrderDeliveryFile_orderId_createdAt_idx" ON "OrderDeliveryFile"("orderId", "createdAt")');

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Notification" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "body" TEXT NOT NULL,
      "href" TEXT,
      "readAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Notification_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt")');
  await prisma.$executeRawUnsafe('ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "href" TEXT');


  // Provider mediation wallet and receiving details. Existing profiles and balances are preserved.
  await prisma.$executeRawUnsafe('ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "receivingCompany" TEXT, ADD COLUMN IF NOT EXISTS "receivingNumber" TEXT, ADD COLUMN IF NOT EXISTS "availableBalance" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "reservedBalance" INTEGER NOT NULL DEFAULT 0');
  // New mediation requests do not depend on the retired service marketplace.
  await prisma.$executeRawUnsafe('ALTER TABLE "Order" ALTER COLUMN "serviceId" DROP NOT NULL');

  // Additive registration profile details; existing profile records remain unchanged.
  await prisma.$executeRawUnsafe('ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "address" TEXT, ADD COLUMN IF NOT EXISTS "dateOfBirth" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "phoneVerifiedAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "phoneOtpLastSentAt" TIMESTAMP(3)');

  // Additive marketplace taxonomy and order requirement answers.
  await prisma.$executeRawUnsafe(`ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'أخرى', ADD COLUMN IF NOT EXISTS "subcategory" TEXT NOT NULL DEFAULT 'عام', ADD COLUMN IF NOT EXISTS "requirements" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`);
  // Legacy deployments may still have a required categoryId column from the old
  // relational taxonomy. Current services store category/subcategory as text.
  // Keep the legacy column and all existing values, but allow new text-taxonomy
  // services to leave it NULL.
  await prisma.$executeRawUnsafe(`
    DO $service_category_compat$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'Service'
          AND column_name = 'categoryId'
          AND is_nullable = 'NO'
      ) THEN
        ALTER TABLE public."Service" ALTER COLUMN "categoryId" DROP NOT NULL;
      END IF;
    END
    $service_category_compat$;
  `);
  // Older database versions may still contain a required priceMinor column.
  // The current Prisma Service model stores price in whole EG units and does not
  // use priceMinor. Keep legacy values intact while allowing current inserts.
  // Some legacy production Service tables still require deliveryDays, although
  // the current marketplace form does not collect that field. Preserve existing
  // values and allow new services to omit this retired column.
  await prisma.$executeRawUnsafe(`
    DO $service_delivery_days_compat$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'Service'
          AND column_name = 'deliveryDays'
          AND is_nullable = 'NO'
      ) THEN
        ALTER TABLE public."Service" ALTER COLUMN "deliveryDays" DROP NOT NULL;
      END IF;
    END
    $service_delivery_days_compat$;
  `);

  await prisma.$executeRawUnsafe(`
    DO $service_price_compat$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'Service'
          AND column_name = 'priceMinor'
          AND is_nullable = 'NO'
      ) THEN
        ALTER TABLE public."Service" ALTER COLUMN "priceMinor" DROP NOT NULL;
      END IF;
    END
    $service_price_compat$;
  `);

  // Public service references are required by the production database.
  await prisma.$executeRawUnsafe('ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "publicCode" TEXT');
  await prisma.$executeRawUnsafe(`UPDATE "Service" SET "publicCode" = 'KH-PUB-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 12)) WHERE "publicCode" IS NULL`);
  await prisma.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS "Service_publicCode_key" ON "Service"("publicCode")');
  await prisma.$executeRawUnsafe('ALTER TABLE "Service" ALTER COLUMN "publicCode" SET NOT NULL');
  await prisma.$executeRawUnsafe('ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "requirementsAnswers" TEXT');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "Service_status_category_subcategory_idx" ON "Service"("status", "category", "subcategory")');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "Service_status_price_idx" ON "Service"("status", "price")');

  console.log("Khedmty marketplace taxonomy and requirements schema compatibility check completed.");
}

main()
  .catch((error) => {
    console.error("Khedmty schema compatibility check failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
