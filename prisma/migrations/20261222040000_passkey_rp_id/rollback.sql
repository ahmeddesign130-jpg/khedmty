-- Reverses the column above. Nothing reads rpId once the code is rolled back, so
-- dropping it restores the previous shape exactly.
ALTER TABLE IF EXISTS "PasskeyCredential" DROP COLUMN IF EXISTS "rpId";
