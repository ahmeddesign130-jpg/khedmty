-- Undo: the identity photos stop being recorded on the store. The files in the
-- private bucket are left alone by this rollback; they are removed with the
-- store when the store is deleted.
ALTER TABLE IF EXISTS "Store"
  DROP COLUMN IF EXISTS "idFrontPath",
  DROP COLUMN IF EXISTS "idBackPath",
  DROP COLUMN IF EXISTS "idSubmittedAt";
