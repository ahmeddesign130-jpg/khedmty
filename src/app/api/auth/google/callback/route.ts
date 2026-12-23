import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, ensurePrimaryAdmin, isOwnerEmail, SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/auth";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { productHost } from "@/config/product.mjs";

export const dynamic = "force-dynamic";
const PRODUCTION_HOST = productHost();
const googleJwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

function googleRedirectUri(req: NextRequest) {
  // The redirect URI must be the host the app is actually served from. The
  // configured base wins; without one, the request's own origin is the truth.
  const origin = PRODUCTION_HOST && process.env.VERCEL_ENV !== "preview" ? `https://${PRODUCTION_HOST}` : req.nextUrl.origin;
  return new URL("/api/auth/google/callback", origin).toString();
}

function fail(req: NextRequest, code: string) {
  const response = NextResponse.redirect(new URL("/login?error=" + code, req.url));
  for (const name of ["khedmty_google_state", "khedmty_google_verifier"]) {
    response.cookies.set(name, "", { path: "/api/auth/google/callback", maxAge: 0 });
  }
  return response;
}

export async function GET(req: NextRequest) {
  try {
    if (process.env.VERCEL_ENV !== "preview" && req.nextUrl.hostname !== PRODUCTION_HOST) {
      const canonicalUrl = new URL("/api/auth/google/callback", `https://${PRODUCTION_HOST}`);
      canonicalUrl.search = req.nextUrl.search;
      return NextResponse.redirect(canonicalUrl);
    }
    const params = req.nextUrl.searchParams;
    if (params.get("error")) return fail(req, "google_denied");
    const code = params.get("code");
    const state = params.get("state");
    const savedState = req.cookies.get("khedmty_google_state")?.value;
    const verifier = req.cookies.get("khedmty_google_verifier")?.value;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = googleRedirectUri(req);

    if (!code || !state || !savedState || state !== savedState || !verifier || !clientId || !clientSecret) {
      console.warn("Google OAuth callback validation failed", {
        hasCode: Boolean(code), hasState: Boolean(state), hasSavedState: Boolean(savedState),
        stateMatches: Boolean(state && savedState && state === savedState),
        hasVerifier: Boolean(verifier), hasClientId: Boolean(clientId), hasClientSecret: Boolean(clientSecret),
        host: req.nextUrl.hostname,
      });
      return fail(req, "google_failed");
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: clientId, client_secret: clientSecret,
        redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier,
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) {
      console.error("Google token exchange failed", tokenResponse.status);
      return fail(req, "google_token");
    }
    const tokenData = await tokenResponse.json() as { id_token?: string };
    if (!tokenData.id_token) return fail(req, "google_token");

    const verified = await jwtVerify(tokenData.id_token, googleJwks, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
    });
    const claims = verified.payload;
    const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
    const subject = typeof claims.sub === "string" ? claims.sub : "";
    const emailVerified = claims.email_verified === true || claims.email_verified === "true";
    if (!subject || !email || !emailVerified) return fail(req, "google_profile");

    const found = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, email: true, role: true, status: true, emailVerifiedAt: true },
    });
    // The owner address signs in as the owner even if no row exists yet: the
    // platform must never be lockable by a missing record.
    const account = found ?? (await isOwnerEmail(email)
      ? await prisma.user.create({
          data: {
            email,
            passwordHash: "",
            role: "SUPER_ADMIN",
            status: "ACTIVE",
            displayName: typeof claims.name === "string" && claims.name ? claims.name : "مالك المنصة",
            emailVerifiedAt: new Date(),
          },
          select: { id: true, email: true, role: true, status: true, emailVerifiedAt: true },
        })
      : null);
    if (!account) return fail(req, "google_account_required");
    const authorizedAccount = await ensurePrimaryAdmin(account);
    if (authorizedAccount.status === "SUSPENDED") return fail(req, "google_disabled");

    const verifiedAccount = !account.emailVerifiedAt
      ? await prisma.user.update({ where: { id: account.id }, data: { emailVerifiedAt: new Date() }, select: { id: true, role: true, status: true } })
      : authorizedAccount;
    // A page that asked to come back to itself wins over the role's default
    // landing, so a merchant who signed in from the payment step returns there.
    const requested = req.cookies.get("khedmty_google_next")?.value || "";
    const requestedPath = requested.startsWith("/") && !requested.startsWith("//") ? requested : "";
    const destination = requestedPath || (verifiedAccount.role === "SUPER_ADMIN"
      ? "/admin"
      : verifiedAccount.role === "STORE_MANAGER"
        ? "/pos"
        : verifiedAccount.role === "CASHIER"
        ? "/pos/sales"
        : "/");
    const sessionToken = await createSession({ id: verifiedAccount.id, role: verifiedAccount.role, status: verifiedAccount.status });
    const response = NextResponse.redirect(new URL(destination, req.url));
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, SESSION_COOKIE_OPTIONS);
    for (const name of ["khedmty_google_state", "khedmty_google_verifier", "khedmty_google_next"]) {
      response.cookies.set(name, "", { path: "/api/auth/google/callback", maxAge: 0 });
    }
    return response;
  } catch (error) {
    console.error("Google authentication error:", error instanceof Error ? error.name : "UnknownError");
    return fail(req, "google_failed");
  }
}
