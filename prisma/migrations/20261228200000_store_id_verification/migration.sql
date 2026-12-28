-- A store's national ID is uploaded, and an admin checks it by hand. These two
-- columns are that decision: when it was made and who made it. Null means the ID
-- has not been checked, which is different from "checked and rejected" (that is
-- the absence of the column plus a written reason in the audit log).
ALTER TABLE IF EXISTS "Store" ADD COLUMN IF NOT EXISTS "idVerifiedAt" TIMESTAMP(3);
ALTER TABLE IF EXISTS "Store" ADD COLUMN IF NOT EXISTS "idVerifiedById" TEXT;
