-- Reverses 20261223150000_payment_details. Touches only what that migration added.
ALTER TABLE IF EXISTS public."StorePayment" DROP COLUMN IF EXISTS "transferDate";
ALTER TABLE IF EXISTS public."StorePayment" DROP COLUMN IF EXISTS "transferFrom";
ALTER TABLE IF EXISTS public."Store" DROP COLUMN IF EXISTS "whatsapp";
