import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { productHost } from "@/config/product.mjs";

export const dynamic = "force-dynamic";
const PRODUCTION_HOST = productHost();

function googleRedirectUri(req: NextRequest) {
  // The redirect URI must be the host the app is actually served from. The
  // configured base wins; without one, the request's own origin is the truth.
  const origin = PRODUCTION_HOST && process.env.VERCEL_ENV !== "preview" ? `https://${PRODUCTION_HOST}` : req.nextUrl.origin;
  return new URL("/api/auth/google/callback", origin).toString();
}

export async function GET(req: NextRequest) {
  const canonicalHost = process.env.VERCEL_ENV === "preview" ? req.nextUrl.hostname : PRODUCTION_HOST;
  if (req.nextUrl.hostname !== canonicalHost) {
    const canonicalUrl = new URL("/api/auth/google", `https://${canonicalHost}`);
    canonicalUrl.search = req.nextUrl.search;
    return NextResponse.redirect(canonicalUrl);
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/login?error=google_not_configured", req.url));

  // Google sign-in is restricted by the callback to existing POS employee accounts.
  const state = randomBytes(32).toString("hex");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = googleRedirectUri(req);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");

  // Where to land afterwards, when the page that started the sign-in needs to
  // come back to itself. Only a path on this site is ever stored.
  const requested = req.nextUrl.searchParams.get("next") || "";
  const next = requested.startsWith("/") && !requested.startsWith("//") ? requested.slice(0, 200) : "";

  const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/auth/google/callback", maxAge: 600 };
  const response = NextResponse.redirect(url);
  if (next) response.cookies.set("khedmty_google_next", next, cookieOptions);
  response.cookies.set("khedmty_google_state", state, cookieOptions);
  response.cookies.set("khedmty_google_verifier", verifier, cookieOptions);
  return response;
}
