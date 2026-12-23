-- Rollback for 20261223120000_cart_checkout.
ALTER TABLE IF EXISTS public."StoreOrder"
  DROP COLUMN IF EXISTS "customerPhone";

ALTER TABLE IF EXISTS public."PlatformSettings"
  DROP COLUMN IF EXISTS "deliveryFeeFlat";
