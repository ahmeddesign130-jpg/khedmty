-- Merchant marketplace.
--
-- A shop registers, picks a subscription plan, pays by transfer and uploads the
-- receipt. Nothing switches on by itself: an admin approves the receipt, and
-- that approval is what makes the store ACTIVE and sets its expiry.
--
-- Written to be safe to run twice. The production database was built by
-- `prisma db push` and the ensure-*.mjs scripts, so it has no migration history
-- for Prisma to reason about; this file is applied directly with psql, and the
-- CI job runs it, then the rollback, then it again, against a throwaway database.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'MERCHANT';

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MerchantStoreStatus') THEN
    CREATE TYPE "MerchantStoreStatus" AS ENUM ('PENDING_PAYMENT', 'PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'EXPIRED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StorePaymentStatus') THEN
    CREATE TYPE "StorePaymentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StorePaymentKind') THEN
    CREATE TYPE "StorePaymentKind" AS ENUM ('CASH_ON_DELIVERY', 'WALLET', 'INSTAPAY', 'BANK_TRANSFER', 'OTHER');
  END IF;
END $$;

ALTER TABLE "PlatformSettings" ADD COLUMN IF NOT EXISTS "paymentInstructions" TEXT;

CREATE TABLE IF NOT EXISTS "SubscriptionPlan" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "months" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SubscriptionPlan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Store" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "logoUrl" TEXT,
  "phone" TEXT,
  "contactEmail" TEXT,
  "address" TEXT,
  "city" TEXT,
  "status" "MerchantStoreStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "ownerId" TEXT NOT NULL,
  "planId" TEXT,
  "subscriptionExpiresAt" TIMESTAMP(3),
  "activatedAt" TIMESTAMP(3),
  "activatedById" TEXT,
  "suspendedReason" TEXT,
  "themePalette" TEXT NOT NULL DEFAULT 'brand',
  "themePrimary" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Store_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Store_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Store_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SubscriptionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "StorePayment" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "planId" TEXT,
  "planName" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "receiptUrl" TEXT NOT NULL,
  "reference" TEXT,
  "status" "StorePaymentStatus" NOT NULL DEFAULT 'PENDING',
  "monthsGranted" INTEGER NOT NULL DEFAULT 1,
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "reviewNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StorePayment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StorePayment_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "StorePayment_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SubscriptionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "PaymentDestination" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "number" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentDestination_pkey" PRIMARY KEY ("id")
);

-- Each store writes the payment methods it accepts, with its own details.
CREATE TABLE IF NOT EXISTS "StorePaymentMethod" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "kind" "StorePaymentKind" NOT NULL,
  "label" TEXT NOT NULL,
  "details" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StorePaymentMethod_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StorePaymentMethod_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Store_slug_key" ON "Store"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Store_ownerId_key" ON "Store"("ownerId");
CREATE INDEX IF NOT EXISTS "Store_status_idx" ON "Store"("status");
CREATE INDEX IF NOT EXISTS "Store_subscriptionExpiresAt_idx" ON "Store"("subscriptionExpiresAt");
CREATE INDEX IF NOT EXISTS "StorePayment_storeId_createdAt_idx" ON "StorePayment"("storeId", "createdAt");
CREATE INDEX IF NOT EXISTS "StorePayment_status_createdAt_idx" ON "StorePayment"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "StorePaymentMethod_storeId_sortOrder_idx" ON "StorePaymentMethod"("storeId", "sortOrder");

-- The two plans the business opened with. They are rows so an admin can change
-- a price, or add a third plan, without a deploy.
INSERT INTO "SubscriptionPlan" ("id", "name", "price", "months", "isActive", "sortOrder", "createdAt")
SELECT 'plan_monthly', 'شهري', 300, 1, true, 0, NOW()
WHERE NOT EXISTS (SELECT 1 FROM "SubscriptionPlan" WHERE "id" = 'plan_monthly');

INSERT INTO "SubscriptionPlan" ("id", "name", "price", "months", "isActive", "sortOrder", "createdAt")
SELECT 'plan_annual', 'سنوي', 1000, 12, true, 1, NOW()
WHERE NOT EXISTS (SELECT 1 FROM "SubscriptionPlan" WHERE "id" = 'plan_annual');

-- The number merchants transfer to. A row, because InstaPay and wallet numbers
-- may differ later and the admin has to be able to change it.
INSERT INTO "PaymentDestination" ("id", "label", "number", "isActive", "sortOrder", "createdAt")
SELECT 'dest_primary', 'فودافون كاش / إنستا باي', '01144091951', true, 0, NOW()
WHERE NOT EXISTS (SELECT 1 FROM "PaymentDestination" WHERE "id" = 'dest_primary');
