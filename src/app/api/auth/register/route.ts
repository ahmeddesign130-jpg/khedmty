import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { TERMS_VERSION } from "@/lib/terms";

export const dynamic = "force-dynamic";

function redirect303(req: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, req.url), 303);
}

/**
 * A customer's own account.
 *
 * Until now the only public door was the merchant one, so somebody who just
 * wanted to buy had no way in. This creates a marketplace account and nothing
 * else: no store, no staff role, no permissions. The merchant journey keeps its
 * own door at /open-store.
 */
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    const accepted = form.get("terms") === "on" || form.get("terms") === "true";

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return redirect303(req, "/register?error=email");
    if (password.length < 8) return redirect303(req, "/register?error=password");
    if (!accepted) return redirect303(req, "/register?error=terms");
    if (name.length < 2) return redirect303(req, "/register?error=name");

    // The same guard the sign-in uses: a hundred accounts a minute from one
    // caller is not a person filling a form.
    const caller = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const attempt = rateLimit(`register:${caller}`, { limit: 10, windowMs: 60 * 60 * 1000 });
    if (!attempt.allowed) return redirect303(req, "/register?error=too_many");

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return redirect303(req, "/register?error=taken");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "CUSTOMER",
        status: "ACTIVE",
        displayName: name,
        emailVerifiedAt: new Date(),
        termsAcceptedAt: new Date(),
        termsVersion: TERMS_VERSION,
      },
      select: { id: true, role: true, status: true },
    });

    await createSession({ id: user.id, role: user.role, status: user.status });
    return redirect303(req, "/?welcome=1");
  } catch (error) {
    console.error("REGISTER_ERROR", error);
    return redirect303(req, "/register?error=server");
  }
}
