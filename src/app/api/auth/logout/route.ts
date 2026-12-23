import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

/**
 * Signing out clears the session cookie on the response itself, so the browser
 * is rid of it whatever else the request did, and lands on the public home page
 * as a signed-out visitor.
 */
export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

// A stray GET is not a sign-out: it must never be triggered by a link, a
// prefetch or a crawler. It sends the person to the page that offers the button.
export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL("/", request.url), 303);
}
