-- A staff account belongs to the business that created it.
--
-- The hole: GET /api/pos/staff listed every STORE_MANAGER and CASHIER on the
-- platform to any store manager, because there was no column to scope by.
-- POS has no store tenant yet, so the tenant key is the account that created the
-- staff member; staffStoreId is filled in when that manager owns a marketplace
-- store, ready for the day POS is tied to a store.
--
-- Additive only: two nullable columns, two indexes, and a backfill that reads the
-- creator from the audit trail instead of guessing.

ALTER TABLE IF EXISTS public."User"
  ADD COLUMN IF NOT EXISTS "staffOwnerId" TEXT,
  ADD COLUMN IF NOT EXISTS "staffStoreId" TEXT;

CREATE INDEX IF NOT EXISTS "User_staffOwnerId_idx" ON public."User" ("staffOwnerId");
CREATE INDEX IF NOT EXISTS "User_staffStoreId_idx" ON public."User" ("staffStoreId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'User_staffOwnerId_fkey') THEN
    ALTER TABLE public."User"
      ADD CONSTRAINT "User_staffOwnerId_fkey"
      FOREIGN KEY ("staffOwnerId") REFERENCES public."User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'User_staffStoreId_fkey') THEN
    ALTER TABLE public."User"
      ADD CONSTRAINT "User_staffStoreId_fkey"
      FOREIGN KEY ("staffStoreId") REFERENCES public."Store"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Every staff account created through the panel recorded its creator in AuditLog.
UPDATE public."User" AS u
  SET "staffOwnerId" = src."actorId"
  FROM (
    SELECT DISTINCT ON (l."targetId") l."targetId", l."actorId"
      FROM public."AuditLog" l
     WHERE l.action = 'POS_STAFF_CREATED'
     ORDER BY l."targetId", l."createdAt" DESC
  ) AS src
  WHERE u.id = src."targetId" AND u."staffOwnerId" IS NULL;

-- Where that creator owns a marketplace store, the staff account carries it too.
UPDATE public."User" AS u
  SET "staffStoreId" = s.id
  FROM public."Store" s
  WHERE s."ownerId" = u."staffOwnerId" AND u."staffStoreId" IS NULL;

-- Accounts with no audit record (created before the audit trail, or by a script)
-- stay NULL on purpose. They are visible to the platform owner and to nobody else,
-- which is the safe side of the mistake.
