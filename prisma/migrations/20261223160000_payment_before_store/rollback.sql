-- Reverses 20261223160000_payment_before_store. A payment with no store cannot
-- exist under the old shape, so those rows are removed by the caller, not here.
ALTER TABLE IF EXISTS public."StorePayment" DROP CONSTRAINT IF EXISTS "StorePayment_userId_fkey";
DROP INDEX IF EXISTS public."StorePayment_userId_createdAt_idx";
ALTER TABLE IF EXISTS public."StorePayment" DROP COLUMN IF EXISTS "userId";
