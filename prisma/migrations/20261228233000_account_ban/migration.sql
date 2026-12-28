-- A ban is a state on the account, not a deletion: the evidence (ID photos, the
-- complaint) has to survive the ban, because it is what the ban rests on.
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "bannedAt" TIMESTAMP(3);
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "banReason" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "bannedById" TEXT;
ALTER TABLE IF EXISTS "User" ADD COLUMN IF NOT EXISTS "banComplaintId" TEXT;
