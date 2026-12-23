-- A subscription request exists before the store does.
--
-- The owner's order is: choose a plan, transfer, send the receipt, get a
-- decision, and only then fill in the store. So a payment must be able to exist
-- with no store, and must point at the person who is paying.
ALTER TABLE IF EXISTS public."StorePayment" ALTER COLUMN "storeId" DROP NOT NULL;

ALTER TABLE IF EXISTS public."StorePayment"
  ADD COLUMN IF NOT EXISTS "userId" TEXT;

CREATE INDEX IF NOT EXISTS "StorePayment_userId_createdAt_idx"
  ON public."StorePayment" ("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StorePayment_userId_fkey'
  ) THEN
    ALTER TABLE public."StorePayment"
      ADD CONSTRAINT "StorePayment_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES public."User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Every payment made before this change already had a store, so the applicant is
-- that store's owner. Filled in once, and never guessed for a row that has none.
UPDATE public."StorePayment" AS p
  SET "userId" = s."ownerId"
  FROM public."Store" AS s
  WHERE p."storeId" = s."id" AND p."userId" IS NULL;
