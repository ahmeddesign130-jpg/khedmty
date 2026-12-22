-- Admin sections, granted per account.
--
-- The owner is an address, not a role, so an admin needs a way to be told which
-- parts of the admin area he may open. Additive only: one nullable-by-default
-- array column, existing rows read as an empty grant.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "adminPermissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
