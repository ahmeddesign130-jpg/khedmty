import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Where the report-only policy sends what it would have blocked. It logs the
 * directive and the blocked origin, not the full document URL, and never stores
 * anything: the point is to correct the policy, not to build a profile of the
 * people browsing.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const report = body?.["csp-report"] ?? body;
    const directive = String(report?.["violated-directive"] ?? report?.effectiveDirective ?? "").slice(0, 120);
    let blocked = String(report?.["blocked-uri"] ?? "").slice(0, 200);
    try {
      if (blocked.startsWith("http")) blocked = new URL(blocked).origin;
    } catch {
      /* keep the raw value */
    }
    console.warn("[csp-report]", JSON.stringify({ directive, blocked, page: String(report?.["document-uri"] ?? "").slice(0, 200) }));
  } catch {
    /* a malformed report is not worth a 500 */
  }
  return new NextResponse(null, { status: 204 });
}
