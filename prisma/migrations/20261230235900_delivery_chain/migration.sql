-- The delivery chain, as records.
--
-- A مندوب carries orders inside one governorate; a دليفري takes the order from
-- him to the customer's door. Each of them gets an offer, may accept or reject,
-- and has two buttons: one when they take the order, one when they hand it over.
-- A refusal goes back to the store. Every one of those moments is a timestamp
-- here, so the customer's "where is my order" is answered from records rather
-- than from a status someone typed.
--
-- The shares are nullable on purpose: until the owner sets them in the platform
-- settings, nothing is computed and no payout exists. A number here would be an
-- invented one.
CREATE TABLE IF NOT EXISTS "CourierProfile" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "governorate" TEXT NOT NULL,
  "available" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CourierProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CourierProfile_userId_key" ON "CourierProfile"("userId");
CREATE INDEX IF NOT EXISTS "CourierProfile_kind_governorate_available_idx" ON "CourierProfile"("kind", "governorate", "available");

CREATE TABLE IF NOT EXISTS "OrderDispatch" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "governorate" TEXT,
  "mandebId" TEXT,
  "mandebOfferedAt" TIMESTAMP(3),
  "mandebAcceptedAt" TIMESTAMP(3),
  "mandebRejectedAt" TIMESTAMP(3),
  "mandebTakenAt" TIMESTAMP(3),
  "deliveryId" TEXT,
  "deliveryOfferedAt" TIMESTAMP(3),
  "deliveryAcceptedAt" TIMESTAMP(3),
  "deliveryRejectedAt" TIMESTAMP(3),
  "deliveryTakenAt" TIMESTAMP(3),
  "handedAt" TIMESTAMP(3),
  "refusedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderDispatch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "OrderDispatch_orderId_key" ON "OrderDispatch"("orderId");

ALTER TABLE "PlatformSettings" ADD COLUMN IF NOT EXISTS "mandebSharePercent" INTEGER;
ALTER TABLE "PlatformSettings" ADD COLUMN IF NOT EXISTS "deliverySharePercent" INTEGER;

DO $$ BEGIN
  ALTER TABLE "CourierProfile" ADD CONSTRAINT "CourierProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "OrderDispatch" ADD CONSTRAINT "OrderDispatch_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "StoreOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
