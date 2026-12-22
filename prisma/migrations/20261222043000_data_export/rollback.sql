-- Reverses the table above. Nothing else references it, so dropping it restores
-- the previous shape exactly. Any export file already downloaded stays with the
-- owner; only the copies held in the database go.
DROP TABLE IF EXISTS "DataExport";
