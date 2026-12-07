import { createHash, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEgyptianPhone, verifyWhatsAppOtp } from "@/lib/authevo";
import { sendKhedmtyCode } from "@/lib/email";

export const dynamic = "force-dynamic";

function hashOtp(userId: string, code: string) {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET || "khedmty"}:${userId}:${code}`)
    .digest("hex");
}
function redirect(req: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, req.url), 303);
}

export async function POST(req: NextRequest) {
  let email = "";
  try {
    const form = await req.formData();
    email = String(form.get("email") || "").trim().toLowerCase();
    const code = String(form.get("code") || "").trim();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !/^\\d{6}$/.test(code)) {
      return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&error=invalid`);
    }
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true, emailOtp: true },
    });
    if (!user || user.emailVerifiedAt || !user.profile?.phone) return redirect(req, "/register");
    if (user.profile.phoneVerifiedAt) return redirect(req, `/verify-email?email=${encodeURIComponent(email)}`);

    const verified = await verifyWhatsAppOtp(normalizeEgyptianPhone(user.profile.phone), code);
    if (!verified) return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&error=wrong`);

    const emailCode = String(randomInt(100000, 1000000));
    await prisma.emailOtp.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        codeHash: hashOtp(user.id, emailCode),
        expiresAt: new Date(Date.now() + 2 * 60 * 1000),
        lastSentAt: new Date(),
      },
      update: {
        codeHash: hashOtp(user.id, emailCode),
        expiresAt: new Date(Date.now() + 2 * 60 * 1000),
        attempts: 0,
        consumedAt: null,
        lastSentAt: new Date(),
      },
    });
    await prisma.profile.update({
      where: { userId: user.id },
      data: { phoneVerifiedAt: new Date() },
    });
    try {
      await sendKhedmtyCode(email, emailCode, "registration");
    } catch (error) {
      console.error("Email OTP after WhatsApp verification failed:", error instanceof Error ? error.name : "UnknownError");
      return redirect(req, `/verify-email?email=${encodeURIComponent(email)}&error=send`);
    }
    return redirect(req, `/verify-email?email=${encodeURIComponent(email)}&phone_verified=1`);
  } catch (error) {
    console.error("WhatsApp OTP verification failed:", error instanceof Error ? error.name : "UnknownError");
    return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&error=server`);
  }
}
