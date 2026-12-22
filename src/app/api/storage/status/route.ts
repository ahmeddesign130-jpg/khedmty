import { NextResponse } from "next/server";
import { storageStatus } from "@/lib/media-storage";

export const dynamic = "force-dynamic";

/**
 * Whether this deployment can store a file at all.
 *
 * The merchant form asks before anyone fills it in, so a missing provider is a
 * sentence at the top of the page rather than a failure after three photos have
 * been picked. Booleans and a provider name only.
 */
export async function GET() {
  const status = storageStatus();
  return NextResponse.json(status, { headers: { "cache-control": "no-store" } });
}
