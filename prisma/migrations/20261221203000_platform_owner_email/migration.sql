-- The platform owner is data, not a deployment constant.
--
-- Until now the owner address lived in an environment variable, so changing it
-- meant a redeploy. It is now a row in PlatformSettings that an owner can change
-- from the admin settings screen. Nullable: an empty value means "no owner
-- configured here", and the code falls back to the environment variable and then
-- to the built-in default.
ALTER TABLE "PlatformSettings" ADD COLUMN "ownerEmail" TEXT;
