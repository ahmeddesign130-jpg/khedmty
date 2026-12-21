import { NextResponse, type NextRequest } from "next/server";

/**
 * The Content-Security-Policy, built for how this app actually loads.
 *
 * Next's bootstrap scripts carry a per-request nonce, which is how the policy
 * avoids 'unsafe-inline' for scripts: the nonce is set on the request headers,
 * Next reads it and stamps its inline scripts, and the same value goes out on the
 * response. 'strict-dynamic' lets those scripts load the chunks they need without
 * naming every chunk.
 *
 * Style is the one place that keeps 'unsafe-inline', and deliberately: this app
 * sets layout through React style attributes, and style attributes are not
 * covered by a nonce. Loosening it there does not loosen script execution.
 *
 * Everything else names its origin. The Supabase origin comes from the
 * environment rather than a wildcard, and Google sign-in is a redirect rather
 * than an embedded frame, so it needs no entry here.
 *
 * It ships as Report-Only first: nothing is blocked, every violation is reported
 * to /api/csp-report so the policy can be corrected against real pages before it
 * is enforced.
 */
export function middleware(request: NextRequest) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  let supabase = "";
  try {
    supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
  } catch {
    supabase = "";
  }
  const dev = process.env.NODE_ENV !== "production";

  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${supabase ? ` ${supabase}` : ""}`,
    "font-src 'self'",
    `connect-src 'self'${supabase ? ` ${supabase}` : ""}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "report-uri /api/csp-report",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy-Report-Only", policy);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
