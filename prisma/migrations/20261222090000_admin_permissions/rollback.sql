-- Reverses the column above. Nothing reads it once the code that used it is
-- rolled back too, so dropping it restores the previous shape exactly.
ALTER TABLE "User" DROP COLUMN IF EXISTS "adminPermissions";
