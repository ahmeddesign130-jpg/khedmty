import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEgyptianPhone, sendWhatsAppOtp } from "@/lib/authevo";

export const dynamic = "force-dynamic";

function redirect(req: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, req.url), 303);
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const email = String(form.get("email") || "").trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return redirect(req, "/register?error=invalid");
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });
    if (!user || user.emailVerifiedAt || !user.profile?.phone) return redirect(req, "/register");
    if (user.profile.phoneVerifiedAt) return redirect(req, `/verify-email?email=${encodeURIComponent(email)}`);
    const lastSentAt = user.profile.phoneOtpLastSentAt;
    if (lastSentAt && Date.now() - lastSentAt.getTime() < 60_000) {
      return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&error=wait`);
    }
    await sendWhatsAppOtp(normalizeEgyptianPhone(user.profile.phone), "ar");
    await prisma.profile.update({
      where: { userId: user.id },
      data: { phoneOtpLastSentAt: new Date() },
    });
    return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&sent=1`);
  } catch (error) {
    console.error("WhatsApp OTP resend failed:", error instanceof Error ? error.name : "UnknownError");
    const form = await req.formData().catch(() => null);
    const email = String(form?.get("email") || "").trim().toLowerCase();
    return redirect(req, `/verify-phone?email=${encodeURIComponent(email)}&error=send`);
  }
}
