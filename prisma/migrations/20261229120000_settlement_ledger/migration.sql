-- The money chain, as a record.
--
-- In a cash sale the platform never holds the money: the customer pays the
-- دليفري, the دليفري pays the مندوب, the مندوب pays the merchant. What the platform
-- must be able to answer is who collected what, who it is owed to, and when it was
-- settled — otherwise the first dispute is one person's word against three.
--
-- The amount is nullable on purpose: until Ahmed says who sets each share, a
-- number here would be invented. The rows and the events exist now so the amounts
-- drop in later without reshaping anything.
CREATE TABLE IF NOT EXISTS "OrderSettlement" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "party" TEXT NOT NULL,
  "userId" TEXT,
  "amount" INTEGER,
  "state" TEXT NOT NULL DEFAULT 'PENDING',
  "collectedAt" TIMESTAMP(3),
  "settledAt" TIMESTAMP(3),
  "settledById" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderSettlement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "OrderSettlement_orderId_party_key" ON "OrderSettlement"("orderId", "party");
CREATE INDEX IF NOT EXISTS "OrderSettlement_party_state_idx" ON "OrderSettlement"("party", "state");

CREATE TABLE IF NOT EXISTS "OrderMoneyEvent" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "amount" INTEGER,
  "fromParty" TEXT,
  "toParty" TEXT,
  "method" TEXT,
  "reference" TEXT,
  "actorId" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderMoneyEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "OrderMoneyEvent_orderId_createdAt_idx" ON "OrderMoneyEvent"("orderId", "createdAt");
