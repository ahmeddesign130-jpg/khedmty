import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { storageBuckets, storageDiagnostics } from "@/lib/storage";
import { storageStatus } from "@/lib/media-storage";
import { isPreviewBuild } from "@/lib/preview-db.mjs";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/* Which build is answering. Vercel writes the commit it built into the runtime,
   so this is the one honest way to say "the site you are looking at is this
   commit" without opening a dashboard. */
const BUILD = {
  commit: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || "unknown",
  environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown",
};

/* A preview has to be able to say which database it is writing to, in one line,
   without a dashboard. This is how the isolation is proven instead of assumed:
   the answer must name the preview database, never the production one. */
async function previewDatabase() {
  if (!isPreviewBuild()) return undefined;
  try {
    const rows = await prisma.$queryRaw<Array<{ database: string; schema: string }>>`
      SELECT current_database() AS database, current_schema() AS schema
    `;
    return rows[0] ?? { database: "unknown", schema: "unknown" };
  } catch {
    return { database: "unknown", schema: "unknown" };
  }
}

export async function GET() {
  try {
    const tables = await prisma.$queryRaw<Array<{
      users: string | null;
      profiles: string | null;
      services: string | null;
      orders: string | null;
      payments: string | null;
      settings: string | null;
      auditLogs: string | null;
      emailOtps: string | null;
      providerNet: string | null;
      orderCommissionRate: string | null;
      adminPermissions: string | null;
      stores: string | null;
      subscriptionPlans: string | null;
      storePayments: string | null;
      storeOrders: string | null;
      merchantRole: string | null;
      storeThemePalette: string | null;
    }>>`
      SELECT
        to_regclass('public."User"')::text AS users,
        to_regclass('public."Profile"')::text AS profiles,
        to_regclass('public."Service"')::text AS services,
        to_regclass('public."Order"')::text AS orders,
        to_regclass('public."Payment"')::text AS payments,
        to_regclass('public."PlatformSettings"')::text AS settings,
        to_regclass('public."AuditLog"')::text AS "auditLogs",
        to_regclass('public."EmailOtp"')::text AS "emailOtps",
        (SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Order' AND column_name = 'providerNet') AS "providerNet",
        (SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Order' AND column_name = 'commissionRate') AS "orderCommissionRate",
        (SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'User' AND column_name = 'adminPermissions') AS "adminPermissions",
        to_regclass('public."Store"')::text AS stores,
        to_regclass('public."SubscriptionPlan"')::text AS "subscriptionPlans",
        to_regclass('public."StorePayment"')::text AS "storePayments",
        to_regclass('public."StoreOrder"')::text AS "storeOrders",
        (SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'UserRole' AND e.enumlabel = 'MERCHANT') AS "merchantRole",
        (SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Store' AND column_name = 'themePalette') AS "storeThemePalette"
    `;

    const missingTables = tables.length === 1 ? Object.entries(tables[0]).filter(([, value]) => !value).map(([name]) => name) : ["User", "Profile", "Service", "Order", "Payment", "PlatformSettings", "AuditLog"];
    // Which parts of the merchant marketplace the database actually has. Booleans
    // only: a store that cannot be created is usually a missing table or enum
    // value, and this says which without opening a dashboard.
    const merchant = tables.length === 1
      ? {
          stores: Boolean(tables[0].stores),
          subscriptionPlans: Boolean(tables[0].subscriptionPlans),
          storePayments: Boolean(tables[0].storePayments),
          storeOrders: Boolean(tables[0].storeOrders),
          merchantRole: Boolean(tables[0].merchantRole),
          storeThemePalette: Boolean(tables[0].storeThemePalette),
        }
      : null;
    const schemaReady = missingTables.length === 0;
    // The provider in use decides readiness. The Supabase bucket probe is still
    // reported, because it is what the older path needs, but it is not the
    // verdict any more.
    // The verdict comes from the same function the storage status endpoint
    // uses. The Supabase bucket detail is reported separately, and only as
    // detail, so "configured" can never mean two different things in two places.
    const status = storageStatus();
    const supabase = status.provider === "supabase" ? await storageBuckets() : null;
    const storage = { provider: status.provider, ready: status.ready, supabase, last: storageDiagnostics };
    const storageReady = status.ready;
    if (!schemaReady) {
      return NextResponse.json(
        { status: "degraded", database: "schema_incomplete", missingTables, merchant, storage, build: BUILD, preview: await previewDatabase() },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { status: storageReady ? "ok" : "degraded", database: "connected", schema: "ready", merchant, storage, build: BUILD, preview: await previewDatabase() },
      { status: 200 }
    );
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json(
      { status: "degraded", database: "unavailable", build: BUILD },
      { status: 503 }
    );
  }
}
