-- Undo: the owner address goes back to living only in the environment.
ALTER TABLE "PlatformSettings" DROP COLUMN IF EXISTS "ownerEmail";
