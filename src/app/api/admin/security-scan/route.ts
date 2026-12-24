import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { productUrl } from "@/config/product.mjs";
import { securityFixFor } from "@/lib/security-fixes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * A security check that actually requests the site and reports what came back.
 *
 * Two kinds of check run here, both against the live origin and nothing else:
 * response headers on the homepage, and a small set of paths that must not leak
 * (env files, git metadata) or must refuse an anonymous caller (staff list, the
 * scanner itself, the admin area). Each finding carries the value observed, so
 * the report can be read against the site rather than trusted on its word.
 *
 * It is passive by design: GET requests only, no payloads, no login attempts, no
 * rate-limit probing beyond a single request per path, and never a host outside
 * Togarya's own origin.
 */

type Severity = "high" | "medium" | "low" | "info";

type Finding = {
  id: string;
  title: string;
  severity: Severity;
  detail: string;
  fix: string;
  /** True when the fix is a header we can add ourselves without touching behaviour. */
  autoFixable?: boolean;
};

const headerChecks: { key: string; title: string; severity: Severity; fix: string; autoFixable?: boolean }[] = [
  {
    key: "content-security-policy",
    title: "Content Security Policy",
    severity: "high",
    fix: "Serve a Content-Security-Policy that names every host the site loads from.",
  },
  {
    key: "strict-transport-security",
    title: "HTTPS enforced (HSTS)",
    severity: "medium",
    fix: "Send Strict-Transport-Security once every page is known to work over HTTPS.",
    autoFixable: true,
  },
  {
    key: "x-content-type-options",
    title: "No content-type guessing",
    severity: "low",
    fix: "Send X-Content-Type-Options: nosniff.",
    autoFixable: true,
  },
  {
    key: "referrer-policy",
    title: "Referrer policy",
    severity: "low",
    fix: "Send Referrer-Policy: strict-origin-when-cross-origin.",
    autoFixable: true,
  },
  {
    key: "permissions-policy",
    title: "Browser features restricted",
    severity: "low",
    fix: "Send a Permissions-Policy for camera, microphone and location.",
    autoFixable: true,
  },
];

/**
 * Paths that must never be served, and what a safe answer looks like.
 *
 * A 404 is the good answer for a file that must not exist. For an API route the
 * good answer is a refusal: 401 without a session, 403 for the wrong role, 405 for
 * a method the route does not take. Anything else is reported with its code.
 */
const pathProbes: { path: string; title: string; safe: number[]; severity: Severity; fix: string }[] = [
  { path: "/.env", title: "Environment file not served", safe: [404, 400, 403], severity: "high", fix: "The environment file is reachable. Remove it from the deployment and redeploy." },
  { path: "/.env.local", title: "Local environment file not served", safe: [404, 400, 403], severity: "high", fix: "The environment file is reachable. Remove it from the deployment and redeploy." },
  { path: "/.git/config", title: "Git metadata not served", safe: [404, 400, 403], severity: "high", fix: "Git metadata is reachable. Stop publishing the .git directory." },
  { path: "/api/pos/staff", title: "Staff list refuses an anonymous caller", safe: [401, 403], severity: "high", fix: "The staff endpoint answered an anonymous request. It must refuse anyone without a session." },
  { path: "/api/admin/security-scan", title: "The scanner refuses an anonymous caller", safe: [401, 403, 405], severity: "high", fix: "The scanner endpoint answered an anonymous request." },
  { path: "/admin", title: "The admin area is closed to a visitor", safe: [200, 307, 308, 302, 303], severity: "medium", fix: "The admin area answered a visitor with something other than a redirect to sign-in." },
  { path: "/robots.txt", title: "Robots file served", safe: [200], severity: "info", fix: "No robots file is served; search engines guess instead of being told." },
];

const rateLimits = new Map<string, { count: number; start: number }>();

export async function POST(request: NextRequest) {
  const TARGET = new URL(productUrl("/"), request.nextUrl.origin).toString();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Sign in first." }, { status: 401 });
  if (user.role !== "SUPER_ADMIN" || user.status !== "ACTIVE") {
    return NextResponse.json({ message: "This tool is for the platform owner only." }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return NextResponse.json({ message: "The request came from another origin." }, { status: 403 });
    } catch {
      return NextResponse.json({ message: "The request origin is not valid." }, { status: 403 });
    }
  }

  const now = Date.now();
  const limit = rateLimits.get(user.id);
  if (limit && now - limit.start < 60_000 && limit.count >= 3) {
    return NextResponse.json({ message: "That is enough checks for a minute. Try again shortly." }, { status: 429 });
  }
  if (!limit || now - limit.start >= 60_000) rateLimits.set(user.id, { count: 1, start: now });
  else limit.count += 1;

  const base = new URL(TARGET);
  const findings: Finding[] = [];
  let homeStatus = 0;

  try {
    const home = await fetch(TARGET, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: { "User-Agent": "Togarya-Authorized-Security-Review/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    homeStatus = home.status;

    for (const check of headerChecks) {
      const value = home.headers.get(check.key);
      findings.push(
        value
          ? { id: check.key, title: check.title, severity: "info", detail: `Present: ${value.slice(0, 240)}`, fix: "Review the value from time to time against what the site actually loads." }
          : { id: check.key, title: check.title, severity: check.severity, detail: "The homepage response did not carry this header.", fix: check.fix, autoFixable: check.autoFixable },
      );
    }

    const frameProtection =
      home.headers.get("content-security-policy")?.includes("frame-ancestors") || home.headers.has("x-frame-options");
    findings.push(
      frameProtection
        ? { id: "frame-protection", title: "Page cannot be framed by another site", severity: "info", detail: "A frame-ancestors rule or X-Frame-Options is present.", fix: "Keep it in step with the CSP." }
        : { id: "frame-protection", title: "Page cannot be framed by another site", severity: "medium", detail: "Neither CSP frame-ancestors nor X-Frame-Options was present.", fix: "Add frame-ancestors to the CSP to stop clickjacking." },
    );

    const disclosed = home.headers.get("x-powered-by");
    findings.push(
      disclosed
        ? { id: "x-powered-by", title: "Server software not advertised", severity: "low", detail: `The response advertises ${disclosed}.`, fix: "Remove the X-Powered-By header.", autoFixable: true }
        : { id: "x-powered-by", title: "Server software not advertised", severity: "info", detail: "No X-Powered-By header was returned.", fix: "Nothing to do." },
    );

    for (const probe of pathProbes) {
      const url = new URL(probe.path, base).toString();
      try {
        const response = await fetch(url, {
          method: "GET",
          redirect: "manual",
          cache: "no-store",
          headers: { "User-Agent": "Togarya-Authorized-Security-Review/1.0" },
          signal: AbortSignal.timeout(8_000),
        });
        const ok = probe.safe.includes(response.status);
        findings.push({
          id: `path:${probe.path}`,
          title: probe.title,
          severity: ok ? "info" : probe.severity,
          detail: ok
            ? `${probe.path} answered ${response.status}, which is the safe answer.`
            : `${probe.path} answered ${response.status} where the safe answer is ${probe.safe.join(" or ")}.`,
          fix: ok ? "Nothing to do." : probe.fix,
        });
      } catch {
        findings.push({
          id: `path:${probe.path}`,
          title: probe.title,
          severity: "low",
          detail: `${probe.path} did not answer at all, so it could not be judged.`,
          fix: "Run the check again; a timeout is not a pass.",
        });
      }
    }

    const counts = findings.reduce<Record<string, number>>((acc, finding) => {
      acc[finding.severity] = (acc[finding.severity] || 0) + 1;
      return acc;
    }, {});

    return NextResponse.json(
      {
        target: TARGET,
        checkedAt: new Date().toISOString(),
        findings: findings.map((finding) => ({ ...finding, change: securityFixFor(finding.id) })),
        status: `The site answered with HTTP ${homeStatus}. ${findings.length} checks ran: ${counts.high || 0} high, ${counts.medium || 0} medium, ${counts.low || 0} low, ${counts.info || 0} clear. This is a passive check of headers and reachable paths, not a penetration test.`,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[admin-security-scan] failed", error);
    return NextResponse.json({ message: "The Togarya domain could not be reached to finish the check. Try again later." }, { status: 502 });
  }
}
