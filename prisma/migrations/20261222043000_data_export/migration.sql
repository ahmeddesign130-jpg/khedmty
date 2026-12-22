-- The file the owner downloads before the account reset removes anything.
--
-- It is a data export, not a database backup: it holds the rows of every table
-- the reset empties, written before the deletion and read back to prove it is
-- readable and complete. The deletion only proceeds on a file that passed that
-- read-back, so the reset is never the only copy of anything.
--
-- Additive only: one new table, nothing existing is altered.
CREATE TABLE IF NOT EXISTS "DataExport" (
  "id" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "counts" TEXT NOT NULL,
  "totalRows" INTEGER NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DataExport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DataExport_createdAt_idx" ON "DataExport"("createdAt");
