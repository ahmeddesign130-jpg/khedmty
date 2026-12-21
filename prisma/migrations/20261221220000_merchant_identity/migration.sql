-- The merchant's national ID, kept on the store row and never public.
--
-- Two object paths into the private verification bucket, plus the moment the
-- merchant submitted them. Nullable: a store can exist before the photos are
-- given, and the queue treats "no paths" as "nothing to review yet".
ALTER TABLE IF EXISTS "Store"
  ADD COLUMN IF NOT EXISTS "idFrontPath" TEXT,
  ADD COLUMN IF NOT EXISTS "idBackPath" TEXT,
  ADD COLUMN IF NOT EXISTS "idSubmittedAt" TIMESTAMP(3);
