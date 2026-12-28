import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, ensurePrimaryAdmin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit.mjs";

export const dynamic = "force-dynamic";

function redirect303(req: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, req.url), 303);
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const email = String(form.get("email") || "").trim().toLowerCase();
    // A return path is honoured only inside this site.
    const requested = String(form.get("next") || "");
    const next = requested.startsWith("/") && !requested.startsWith("//") ? requested : "";
    const password = String(form.get("password") || "");
    if (!email || !password) return redirect303(req, "/login?error=missing");

    // Guessing a password should cost more than trying. The window is per
    // address and per caller, so one person fumbling their own password does not
    // lock anyone else out.
    const caller = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const attempt = rateLimit(`login:${email}:${caller}`, { limit: 8, windowMs: 10 * 60 * 1000 });
    if (!attempt.allowed) return redirect303(req, "/login?error=too_many");

    const account = await prisma.user.findUnique({ where: { email } });
    if (!account) return redirect303(req, "/login?error=invalid");
    const passwordMatches = await bcrypt.compare(password, account.passwordHash);
    if (!passwordMatches) return redirect303(req, "/login?error=invalid");
    if (account.status === "SUSPENDED") return redirect303(req, "/login?error=suspended");
    if (account.bannedAt) return redirect303(req, "/login?error=banned");
    if (!account.emailVerifiedAt) {
      return redirect303(req, `/verify-email?email=${encodeURIComponent(email)}&error=required`);
    }

    const user = await ensurePrimaryAdmin(account);
    await createSession({ id: user.id, role: user.role, status: user.status });
    // The platform owner lands in the admin area, a store's staff land in the
    // POS, and everyone else is a marketplace account: they sign in to shop or to
    // run their own store, and go back to the marketplace.
    if (next) return redirect303(req, next);
    if (user.role === "SUPER_ADMIN") return redirect303(req, "/admin");
    if (user.role === "STORE_MANAGER") return redirect303(req, "/pos");
    if (user.role === "CASHIER") return redirect303(req, "/pos/sales");
    return redirect303(req, "/");
  } catch (error) {
    console.error("Login error:", error);
    return redirect303(req, "/login?error=server");
  }
}
