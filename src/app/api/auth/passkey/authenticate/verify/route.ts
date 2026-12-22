import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import { createSession, SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/auth";
import { consumePasskeyChallenge, passkeyOrigin, passkeyRpId, requestHost } from "@/lib/passkeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const host = requestHost(req.headers);
    const rpID = passkeyRpId(host);
    const origin = passkeyOrigin(host);
    if (!rpID || !origin) return NextResponse.json({ error: "تعذر تحديد عنوان الموقع." }, { status: 400 });
    const body = await req.json() as AuthenticationResponseJSON;
    const saved = await consumePasskeyChallenge("authenticate");
    if (!saved) return NextResponse.json({ error: "انتهت صلاحية المحاولة. ابدأ تسجيل الدخول مرة أخرى." }, { status: 400 });
    const credential = await prisma.passkeyCredential.findUnique({
      where: { credentialId: body.id },
      include: { user: { select: { id: true, role: true, status: true } } },
    });
    if (!credential || credential.user.status === "SUSPENDED") {
      return NextResponse.json({ error: "مفتاح الدخول غير مسجل أو الحساب موقوف." }, { status: 401 });
    }
    // A key made on another address is not usable here. Keys recorded before the
    // host was stored carry no rpId, and the browser has already refused them
    // anywhere but their own host, so they are let through.
    if (credential.rpId && credential.rpId !== rpID) {
      return NextResponse.json({ error: "مفتاح الدخول هذا مسجّل على عنوان آخر. ادخل بكلمة المرور أو جوجل، ثم أضف مفتاحًا جديدًا." }, { status: 401 });
    }
    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: saved.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: credential.credentialId,
        publicKey: new Uint8Array(Buffer.from(credential.publicKey, "base64")),
        counter: credential.counter,
        transports: credential.transports as never,
      },
    });
    if (!verification.verified) return NextResponse.json({ error: "تعذر التحقق من مفتاح الدخول." }, { status: 401 });
    await prisma.passkeyCredential.update({
      where: { id: credential.id },
      data: { counter: verification.authenticationInfo.newCounter, lastUsedAt: new Date(), backedUp: verification.authenticationInfo.credentialBackedUp },
    });
    const token = await createSession({ id: credential.user.id, role: credential.user.role, status: credential.user.status });
    const destination = credential.user.role === "SUPER_ADMIN" ? "/admin"
      : credential.user.role === "PROVIDER" && credential.user.status === "PENDING" ? "/register/provider-details"
      : credential.user.role === "PROVIDER" ? "/provider" : "/services";
    const response = NextResponse.json({ verified: true, redirect: destination });
    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    console.error("Passkey authentication verification failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "تعذر التحقق من البصمة أو قفل الشاشة. جرّب مرة أخرى." }, { status: 401 });
  }
}
