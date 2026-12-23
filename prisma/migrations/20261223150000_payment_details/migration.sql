-- What a merchant tells us when paying, and where customers reach the store.
--
-- Additive only: three nullable columns, so nothing existing changes meaning.
ALTER TABLE IF EXISTS public."Store"
  ADD COLUMN IF NOT EXISTS "whatsapp" TEXT;

ALTER TABLE IF EXISTS public."StorePayment"
  ADD COLUMN IF NOT EXISTS "transferFrom" TEXT;

ALTER TABLE IF EXISTS public."StorePayment"
  ADD COLUMN IF NOT EXISTS "transferDate" TIMESTAMP(3);
