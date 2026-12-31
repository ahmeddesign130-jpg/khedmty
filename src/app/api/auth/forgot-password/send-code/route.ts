import { createHash, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendKhedmtyCode } from "@/lib/email";

export const dynamic = "force-dynamic";
const hash = (id: string, code: string) => createHash("sha256").update(`${process.env.AUTH_SECRET}:${id}:${code}`).digest("hex");
const go = (req: NextRequest, path: string) => NextResponse.redirect(new URL(path, req.url), 303);

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const email = String(form.get("email") || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return go(req, "/forgot-password?error=email");
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, emailVerifiedAt: true } });
    // Avoid disclosing whether an email exists.
    if (!user || !user.emailVerifiedAt) return go(req, "/forgot-password?step=verify&email=" + encodeURIComponent(email) + "&sent=1");
    const previous = await prisma.emailOtp.findUnique({ where: { userId: user.id } });
    if (previous && Date.now() - previous.lastSentAt.getTime() < 60_000) {
      return go(req, `/forgot-password?step=verify&email=${encodeURIComponent(email)}&error=wait`);
    }
    // Five codes an hour for one account. The minute wait stops a person
    // clicking twice; this stops a script mailing someone all evening.
    const asked = await prisma.auditLog.count({
      where: { action: "password_reset.requested", targetId: user.id, createdAt: { gte: new Date(Date.now() - 60 * 60_000) } },
    });
    if (asked >= 5) return go(req, `/forgot-password?step=verify&email=${encodeURIComponent(email)}&error=limit`);
    const code = String(randomInt(100000, 1000000));
    await prisma.emailOtp.upsert({
      where: { userId: user.id },
      create: { userId: user.id, codeHash: hash(user.id, code), expiresAt: new Date(Date.now() + 5 * 60_000), lastSentAt: new Date() },
      update: { codeHash: hash(user.id, code), expiresAt: new Date(Date.now() + 5 * 60_000), attempts: 0, consumedAt: null, lastSentAt: new Date() },
    });
    await prisma.auditLog.create({
      data: { actorId: user.id, action: "password_reset.requested", targetType: "USER", targetId: user.id, details: null },
    });
    await sendKhedmtyCode(email, code, "password_reset");
    return go(req, `/forgot-password?step=verify&email=${encodeURIComponent(email)}&sent=1`);
  } catch (error) {
    console.error("Password reset email error:", error);
    return go(req, "/forgot-password?error=send");
  }
}
