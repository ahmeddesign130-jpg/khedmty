-- Complaints against a store, and the only path by which an identity document
-- may ever be shown to someone who is not the owner.
--
-- A complaint is filed by a signed-in customer or courier, with evidence. The
-- owner reads it and decides; the release of the store's ID photos is a separate
-- recorded decision, never automatic, and it names the complaint that justified
-- it.
CREATE TABLE IF NOT EXISTS "Complaint" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "complainantId" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "evidencePath" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "decisionNote" TEXT,
  "releasedFront" BOOLEAN NOT NULL DEFAULT false,
  "releasedBack" BOOLEAN NOT NULL DEFAULT false,
  "releasedAt" TIMESTAMP(3),
  "releasedById" TEXT,
  "merchantNotifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Complaint_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Complaint_storeId_createdAt_idx" ON "Complaint"("storeId", "createdAt");
CREATE INDEX IF NOT EXISTS "Complaint_status_createdAt_idx" ON "Complaint"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Complaint_complainantId_idx" ON "Complaint"("complainantId");
