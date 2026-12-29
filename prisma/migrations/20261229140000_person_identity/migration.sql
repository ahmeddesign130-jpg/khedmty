-- Identity documents per person, not per store.
--
-- The store's ID belongs to the merchant; a cashier, a manager, a مندوب and a
-- دليفري each need their own, and a badge on the store says nothing about who is
-- standing at the till. The selfie is stored to be compared by hand against the
-- ID by an admin; nothing here claims machine verification.
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idFrontPath" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idBackPath" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "selfiePath" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idSubmittedAt" TIMESTAMP(3);
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idVerifiedAt" TIMESTAMP(3);
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idVerifiedById" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "idVerifyNote" TEXT;
