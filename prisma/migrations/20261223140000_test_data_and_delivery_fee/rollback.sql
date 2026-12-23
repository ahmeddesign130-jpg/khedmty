-- Rollback for 20261223140000_test_data_and_delivery_fee.
UPDATE public."PlatformSettings"
  SET "deliveryFeeFlat" = 0
  WHERE "deliveryFeeFlat" IS NULL;

ALTER TABLE IF EXISTS public."PlatformSettings"
  ALTER COLUMN "deliveryFeeFlat" SET DEFAULT 0;

ALTER TABLE IF EXISTS public."PlatformSettings"
  ALTER COLUMN "deliveryFeeFlat" SET NOT NULL;

ALTER TABLE IF EXISTS public."Store"
  DROP COLUMN IF EXISTS "isTest";
