-- Two corrections to how the platform counts and charges.
--
-- 1. A store the platform creates to test itself is marked, so its orders never
--    appear in the owner's numbers. Additive and idempotent.
-- 2. The delivery fee becomes nullable. Zero was a default I introduced, not a
--    decision the owner made, and a zero fee at checkout reads as free delivery.
--    Null means "not configured", and checkout refuses until it is set.
ALTER TABLE IF EXISTS public."Store"
  ADD COLUMN IF NOT EXISTS "isTest" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE IF EXISTS public."PlatformSettings"
  ALTER COLUMN "deliveryFeeFlat" DROP DEFAULT;

ALTER TABLE IF EXISTS public."PlatformSettings"
  ALTER COLUMN "deliveryFeeFlat" DROP NOT NULL;

-- The zero that is already stored was never a decision, so it becomes "unset".
UPDATE public."PlatformSettings"
  SET "deliveryFeeFlat" = NULL
  WHERE "deliveryFeeFlat" = 0;
