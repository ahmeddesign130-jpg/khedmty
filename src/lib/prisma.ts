import { PrismaClient } from "@prisma/client";
import { isPreviewBuild, previewDatabaseName } from "@/lib/preview-db.mjs";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function prismaDatabaseUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    // A preview deployment inherits the production connection string. This is
    // the one place the running app steps away from it, by the same rule the
    // build used, so a preview never reads or writes production's tables.
    if (isPreviewBuild()) url.pathname = `/${previewDatabaseName()}`;
    if (url.port === "6543" || url.hostname.includes(".pooler.supabase.com")) {
      url.searchParams.set("pgbouncer", "true");
      url.searchParams.set("statement_cache_size", "0");
      // One connection per instance is what the pooler wants, so a page's
      // queries queue instead of opening more. Queuing is fine; throwing after
      // ten seconds is not, so a request waits longer before it gives up.
      if (!url.searchParams.has("connection_limit")) url.searchParams.set("connection_limit", "1");
    }
    // Whatever the provider, a request waits for the connection instead of
    // failing at ten seconds: a cold start runs the schema check first, and a
    // page with many reads behind it was giving up while that ran.
    if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "25");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "15");
    return url.toString();
  } catch {
    return raw;
  }
}

const basePrisma = globalForPrisma.prisma ?? new PrismaClient({
  datasources: { db: { url: prismaDatabaseUrl() } },
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = basePrisma;
}

let compatibilitySchemaPromise: Promise<void> | undefined;

async function ensureCompatibilitySchema() {
  if (!compatibilitySchemaPromise) {
    compatibilitySchemaPromise = (async () => {
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "displayName" TEXT NOT NULL DEFAULT 'مستخدم'`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMPTZ`
      );
      // Admin sections are granted per account; an existing database gets the
      // column here so a deploy does not wait for a migration to be applied.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "adminPermissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`
      );
      // Existing accounts predate email OTP and remain usable; new registrations
      // explicitly keep this column NULL until the submitted code is verified.
      await basePrisma.$executeRawUnsafe(
        `UPDATE public."User" SET "emailVerifiedAt" = "createdAt"
         WHERE "emailVerifiedAt" IS NULL AND "createdAt" < NOW() - INTERVAL '2 minutes'`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."EmailOtp" (
          "id" TEXT PRIMARY KEY,
          "userId" TEXT NOT NULL UNIQUE REFERENCES public."User"("id") ON DELETE CASCADE,
          "codeHash" TEXT NOT NULL,
          "expiresAt" TIMESTAMPTZ NOT NULL,
          "attempts" INTEGER NOT NULL DEFAULT 0,
          "consumedAt" TIMESTAMPTZ,
          "lastSentAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "EmailOtp_expiresAt_idx" ON public."EmailOtp" ("expiresAt")`
      );
      await basePrisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS public."PasskeyCredential" (
          "id" TEXT PRIMARY KEY,
          "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
          "credentialId" TEXT NOT NULL UNIQUE,
          "publicKey" TEXT NOT NULL,
          "counter" INTEGER NOT NULL DEFAULT 0,
          "transports" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
          "deviceType" TEXT,
          "backedUp" BOOLEAN NOT NULL DEFAULT FALSE,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "lastUsedAt" TIMESTAMPTZ
        )
      `);
      await basePrisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "PasskeyCredential_userId_createdAt_idx" ON public."PasskeyCredential" ("userId", "createdAt")`
      );
      await basePrisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS public."PasskeyChallenge" (
          "id" TEXT PRIMARY KEY,
          "tokenHash" TEXT NOT NULL UNIQUE,
          "challenge" TEXT NOT NULL,
          "userId" TEXT,
          "purpose" TEXT NOT NULL,
          "expiresAt" TIMESTAMPTZ NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await basePrisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "PasskeyChallenge_expiresAt_idx" ON public."PasskeyChallenge" ("expiresAt")`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Service"
         ADD COLUMN IF NOT EXISTS "price" INTEGER NOT NULL DEFAULT 0`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Order"
         ADD COLUMN IF NOT EXISTS "orderNo" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `UPDATE public."Order"
         SET "orderNo" = 'KH-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 16))
         WHERE "orderNo" IS NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE UNIQUE INDEX IF NOT EXISTS "Order_orderNo_key" ON public."Order" ("orderNo")`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Order" ALTER COLUMN "orderNo" SET NOT NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Service"
         ADD COLUMN IF NOT EXISTS "mediaUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Service" ADD COLUMN IF NOT EXISTS "reviewNote" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Service" ADD COLUMN IF NOT EXISTS "serviceNo" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Order" ADD COLUMN IF NOT EXISTS "customerContact" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "termsAcceptedAt" TIMESTAMPTZ,
         ADD COLUMN IF NOT EXISTS "termsVersion" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Order"
         ADD COLUMN IF NOT EXISTS "servicePrice" INTEGER NOT NULL DEFAULT 0,
         ADD COLUMN IF NOT EXISTS "commissionRate" INTEGER NOT NULL DEFAULT 20,
         ADD COLUMN IF NOT EXISTS "commission" INTEGER NOT NULL DEFAULT 0,
         ADD COLUMN IF NOT EXISTS "providerNet" INTEGER NOT NULL DEFAULT 0,
         ADD COLUMN IF NOT EXISTS "total" INTEGER NOT NULL DEFAULT 0`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Order"
         ALTER COLUMN "commissionRate" SET DEFAULT 20`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."PlatformSettings" (
          "id" TEXT NOT NULL DEFAULT 'main',
          "commissionRate" INTEGER NOT NULL DEFAULT 20,
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
        )`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings"
         ADD COLUMN IF NOT EXISTS "commissionRate" INTEGER NOT NULL DEFAULT 20,
         ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings"
         ALTER COLUMN "commissionRate" SET DEFAULT 20`
      );
      // Complaints: the only route by which an ID document can be released.
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."Complaint" (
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
          CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
        )`
      );
      // The merchant's national ID paths, kept on the store row.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Store"
         ADD COLUMN IF NOT EXISTS "idFrontPath" TEXT,
         ADD COLUMN IF NOT EXISTS "idBackPath" TEXT,
         ADD COLUMN IF NOT EXISTS "idSubmittedAt" TIMESTAMP(3)`
      );
      // A person's own identity documents, separate from their store's.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "idFrontPath" TEXT,
         ADD COLUMN IF NOT EXISTS "idBackPath" TEXT,
         ADD COLUMN IF NOT EXISTS "selfiePath" TEXT,
         ADD COLUMN IF NOT EXISTS "idSubmittedAt" TIMESTAMP(3),
         ADD COLUMN IF NOT EXISTS "idVerifiedAt" TIMESTAMP(3),
         ADD COLUMN IF NOT EXISTS "idVerifiedById" TEXT,
         ADD COLUMN IF NOT EXISTS "idVerifyNote" TEXT`
      );
      // The money chain per order: who is owed what, and each handover.
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."OrderSettlement" (
          "id" TEXT NOT NULL,
          "orderId" TEXT NOT NULL,
          "party" TEXT NOT NULL,
          "userId" TEXT,
          "amount" INTEGER,
          "state" TEXT NOT NULL DEFAULT 'PENDING',
          "collectedAt" TIMESTAMP(3),
          "settledAt" TIMESTAMP(3),
          "settledById" TEXT,
          "note" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "OrderSettlement_pkey" PRIMARY KEY ("id")
        )`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."OrderMoneyEvent" (
          "id" TEXT NOT NULL,
          "orderId" TEXT NOT NULL,
          "kind" TEXT NOT NULL,
          "amount" INTEGER,
          "fromParty" TEXT,
          "toParty" TEXT,
          "method" TEXT,
          "reference" TEXT,
          "actorId" TEXT,
          "note" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "OrderMoneyEvent_pkey" PRIMARY KEY ("id")
        )`
      );
      // A ban on an account: the state, who decided, and on which complaint.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."User"
         ADD COLUMN IF NOT EXISTS "bannedAt" TIMESTAMP(3),
         ADD COLUMN IF NOT EXISTS "banReason" TEXT,
         ADD COLUMN IF NOT EXISTS "bannedById" TEXT,
         ADD COLUMN IF NOT EXISTS "banComplaintId" TEXT`
      );
      // The governorates a store publishes into, and the governorate list itself.
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."Governorate" (
          "id" TEXT NOT NULL,
          "nameAr" TEXT NOT NULL,
          "nameEn" TEXT NOT NULL,
          "code" TEXT NOT NULL,
          "isActive" BOOLEAN NOT NULL DEFAULT true,
          "sortOrder" INTEGER NOT NULL DEFAULT 0,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "Governorate_pkey" PRIMARY KEY ("id")
        )`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."StoreGovernorate" (
          "id" TEXT NOT NULL,
          "storeId" TEXT NOT NULL,
          "governorateId" TEXT NOT NULL,
          "isActive" BOOLEAN NOT NULL DEFAULT true,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "StoreGovernorate_pkey" PRIMARY KEY ("id")
        )`
      );
      // The admin's decision on the ID photos: when it was made and by whom.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Store"
         ADD COLUMN IF NOT EXISTS "idVerifiedAt" TIMESTAMP(3),
         ADD COLUMN IF NOT EXISTS "idVerifiedById" TEXT`
      );
      // The file the owner keeps before a reset: a data export, not a backup.
      await basePrisma.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS public."DataExport" (
          "id" TEXT NOT NULL,
          "createdById" TEXT NOT NULL,
          "counts" TEXT NOT NULL,
          "totalRows" INTEGER NOT NULL,
          "sizeBytes" INTEGER NOT NULL,
          "content" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "DataExport_pkey" PRIMARY KEY ("id")
        )`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "DataExport_createdAt_idx" ON public."DataExport"("createdAt")`
      );
      // The category colour. The schema has always declared it; a database built
      // before it was added never received it, so reading a category failed.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Category"
         ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '#B45309',
         ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
         ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
         ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3)`
      );
      // updatedAt carries no database default in the schema, so the column is
      // filled and made NOT NULL rather than given one.
      await basePrisma.$executeRawUnsafe(
        `UPDATE public."Category" SET "updatedAt" = COALESCE("createdAt", CURRENT_TIMESTAMP) WHERE "updatedAt" IS NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Category" ALTER COLUMN "updatedAt" SET NOT NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Category" ALTER COLUMN "updatedAt" DROP DEFAULT`
      );
      // Checkout: the phone agreed for a delivery, and a flat fee the owner sets.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StoreOrder" ADD COLUMN IF NOT EXISTS "customerPhone" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings" ADD COLUMN IF NOT EXISTS "deliveryFeeFlat" INTEGER NOT NULL DEFAULT 0`
      );
      // A test store is marked so its orders never count as the platform's numbers,
      // and the delivery fee becomes nullable: unset is not the same as zero.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Store" ADD COLUMN IF NOT EXISTS "isTest" BOOLEAN NOT NULL DEFAULT false`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings" ALTER COLUMN "deliveryFeeFlat" DROP DEFAULT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings" ALTER COLUMN "deliveryFeeFlat" DROP NOT NULL`
      );
      // What the merchant tells us at payment, and the number customers reach the
      // store on. Additive and nullable, so an older row stays valid.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Store" ADD COLUMN IF NOT EXISTS "whatsapp" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StorePayment" ADD COLUMN IF NOT EXISTS "transferFrom" TEXT`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StorePayment" ADD COLUMN IF NOT EXISTS "transferDate" TIMESTAMP(3)`
      );
      // A subscription request can exist before its store: the transfer is
      // approved first, and the store is built from the details afterwards.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StorePayment" ALTER COLUMN "storeId" DROP NOT NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StorePayment" ADD COLUMN IF NOT EXISTS "userId" TEXT`
      );
      // A leftover slug column in the category table is NOT NULL with no default,
      // which refused every insert. The platform addresses a category by name, so
      // the column is relaxed until a real slug field exists.
      await basePrisma.$executeRawUnsafe(
        `DO $category_slug$
         BEGIN
           IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='Category' AND column_name='slug') THEN
             ALTER TABLE public."Category" ALTER COLUMN "slug" DROP NOT NULL;
           END IF;
         END $category_slug$`
      );
      // A storefront product's marketplace category, so a customer can browse one
      // category across every store. Nullable: an uncategorised product still
      // sells from its own store page.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."StorefrontProduct"
         ADD COLUMN IF NOT EXISTS "categoryId" TEXT`
      );
      // The host each passkey was made on, so a host change stops orphaning keys.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PasskeyCredential"
         ADD COLUMN IF NOT EXISTS "rpId" TEXT`
      );
      // The platform owner address, so it can be changed without a redeploy.
      // Recorded as a written migration with a rollback; this keeps existing
      // databases in step on the next build, the same way the columns above do.
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."PlatformSettings"
         ADD COLUMN IF NOT EXISTS "ownerEmail" TEXT`
      );
      // AuditLog.details is a free-form string in Prisma. Normalize legacy JSONB safely.
      await basePrisma.$executeRawUnsafe(`DO $audit_log_compat$
      DECLARE details_type TEXT;
      BEGIN
        SELECT data_type INTO details_type
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'AuditLog' AND column_name = 'details';
        IF details_type = 'jsonb' THEN
          ALTER TABLE public."AuditLog"
          ALTER COLUMN "details" TYPE TEXT
          USING CASE
            WHEN jsonb_typeof("details") = 'string' THEN "details" #>> '{}'
            ELSE "details"::text
          END;
        ELSIF details_type IS NOT NULL AND details_type <> 'text' THEN
          ALTER TABLE public."AuditLog"
          ALTER COLUMN "details" TYPE TEXT USING "details"::text;
        END IF;
      END
      $audit_log_compat$;
      `);
      // Payment-review compatibility: preserve legacy rows while adding all fields used by the current workflow.
      await basePrisma.$executeRawUnsafe("ALTER TABLE IF EXISTS public.\"Payment\" ADD COLUMN IF NOT EXISTS \"method\" TEXT NOT NULL DEFAULT 'OTHER', ADD COLUMN IF NOT EXISTS \"receiptUrl\" TEXT, ADD COLUMN IF NOT EXISTS \"amount\" INTEGER, ADD COLUMN IF NOT EXISTS \"reviewNote\" TEXT, ADD COLUMN IF NOT EXISTS \"reviewedAt\" TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS \"transferReference\" TEXT, ADD COLUMN IF NOT EXISTS \"transferDate\" TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS \"aiReceiptStatus\" TEXT, ADD COLUMN IF NOT EXISTS \"aiReceiptAmount\" INTEGER, ADD COLUMN IF NOT EXISTS \"aiReceiptConfidence\" INTEGER, ADD COLUMN IF NOT EXISTS \"aiReceiptNotes\" TEXT, ADD COLUMN IF NOT EXISTS \"aiReceiptCheckedAt\" TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS \"createdAt\" TIMESTAMPTZ NOT NULL DEFAULT NOW()");
      await basePrisma.$executeRawUnsafe("UPDATE public.\"Payment\" AS p SET \"amount\" = o.\"total\" FROM public.\"Order\" AS o WHERE p.\"orderId\" = o.\"id\" AND p.\"amount\" IS NULL");
      await basePrisma.$executeRawUnsafe("UPDATE public.\"Payment\" SET \"amount\" = 0 WHERE \"amount\" IS NULL");
      await basePrisma.$executeRawUnsafe("ALTER TABLE public.\"Payment\" ALTER COLUMN \"amount\" SET DEFAULT 0");
      await basePrisma.$executeRawUnsafe("ALTER TABLE public.\"Payment\" ALTER COLUMN \"amount\" SET NOT NULL");

      await basePrisma.$executeRawUnsafe(
        `UPDATE public."Service"
         SET "serviceNo" = 'KH-SRV-' || UPPER(SUBSTRING(MD5("id") FROM 1 FOR 12))
         WHERE "serviceNo" IS NULL`
      );
      await basePrisma.$executeRawUnsafe(
        `CREATE UNIQUE INDEX IF NOT EXISTS "Service_serviceNo_key" ON public."Service" ("serviceNo")`
      );
      await basePrisma.$executeRawUnsafe(
        `ALTER TABLE IF EXISTS public."Service" ALTER COLUMN "serviceNo" SET NOT NULL`
      );
    })().catch((error) => {
      compatibilitySchemaPromise = undefined;
      throw error;
    });
  }
  await compatibilitySchemaPromise;
}

export const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        await ensureCompatibilitySchema();
        return query(args);
      },
    },
  },
});
