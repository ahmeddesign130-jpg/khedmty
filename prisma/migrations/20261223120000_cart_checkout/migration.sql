-- What checkout needs and the order table did not carry: the phone the customer
-- gave for the delivery, and a flat delivery fee the owner can set.
--
-- Additive and idempotent. The fee defaults to zero: the platform does not invent
-- a price, and a zero fee is the honest state until the owner sets one.
ALTER TABLE IF EXISTS public."StoreOrder"
  ADD COLUMN IF NOT EXISTS "customerPhone" TEXT;

ALTER TABLE IF EXISTS public."PlatformSettings"
  ADD COLUMN IF NOT EXISTS "deliveryFeeFlat" INTEGER NOT NULL DEFAULT 0;
