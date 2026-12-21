-- The platform owner is data, not a deployment constant.
--
-- Until now the owner address lived in an environment variable, so changing it
-- meant a redeploy. It is now a row in PlatformSettings that an owner can change
-- from the admin settings screen. Nullable: an empty value means "no owner
-- configured here", and the code falls back to the environment variable and then
-- to the built-in default.
-- IF NOT EXISTS so the statement is safe on a database the schema push already
-- brought up to date, which is how CI and the build both run it.
ALTER TABLE IF EXISTS "PlatformSettings" ADD COLUMN IF NOT EXISTS "ownerEmail" TEXT;
